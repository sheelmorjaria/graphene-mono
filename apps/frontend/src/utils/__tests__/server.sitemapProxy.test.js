import { describe, it, expect, afterEach } from 'vitest';
import { readFileSync } from 'fs';
import { createServer as createNetServer } from 'net';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..'); // apps/frontend

// server.js is an ESM script with top-level side effects (it listens on
// import). We exercise its sitemap-proxy path by spawning it as a child
// process and talking HTTP to it — the only honest way to test the real
// server. (Before 2026-12-14 an upstream error mid-stream crashed the whole
// frontend with ERR_HTTP_HEADERS_SENT.)

const PORT = 3998;
const BASE = `http://127.0.0.1:${PORT}`;

const spawnServer = (env = {}) => {
  const child = spawn(process.execPath, ['server.js'], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(PORT), ...env },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  return child;
};

const waitForServer = async (child, ms = 8000) => {
  const start = Date.now();
  while (Date.now() - start < ms) {
    try {
      const r = await fetch(`${BASE}/robots.txt`);
      if (r.ok) return true;
    } catch { /* not up yet */ }
    if (child.exitCode !== null) throw new Error(`server exited early with ${child.exitCode}`);
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('server did not start');
};

describe('server.js sitemap proxy (real HTTP)', () => {
  let child;
  afterEach(async () => {
    if (child && child.exitCode === null) child.kill('SIGKILL');
    child = null;
  });

  it('serves the local build-time sitemap when present', async () => {
    child = spawnServer();
    await waitForServer(child);
    const r = await fetch(`${BASE}/sitemap.xml`);
    // In this repo state dist/sitemap.xml is produced by the prerender step;
    // locally it may be absent, in which case the proxy runs. Either way the
    // server must answer, not hang.
    expect([200, 502]).toContain(r.status);
    expect(['application/xml; charset=utf-8', 'application/xml']).toContain(r.headers.get('content-type'));
  }, 20000);

  it('does NOT crash when there is no local sitemap and the upstream fails mid-stream; keeps serving', async () => {
    // Regression (2026-12-14): dist/sitemap.xml absent + upstream erroring
    // after headers were sent threw ERR_HTTP_HEADERS_SENT and KILLED the
    // frontend server. Upstream: accepts, sends headers + a partial body,
    // then destroys the socket — the exact failure that crashed it.
    const bad = createNetServer((socket) => {
      socket.once('data', () => {
        socket.write('HTTP/1.1 200 OK\r\nContent-Type: application/xml\r\nContent-Length: 5000\r\n\r\n<urlset>');
        setTimeout(() => socket.destroy(), 30);
      });
    });
    await new Promise((r) => bad.listen(0, '127.0.0.1', r));
    const badPort = bad.address().port;
    child = spawnServer({ SITEMAP_BACKEND_URL: `http://127.0.0.1:${badPort}/sitemap.xml` });
    await waitForServer(child);
    try {
      const r = await fetch(`${BASE}/sitemap.xml`);
      // A clean 502 (or a truncated response whose socket is closed) — never
      // a dead server.
      expect([200, 502]).toContain(r.status);
      const alive = await fetch(`${BASE}/robots.txt`);
      expect(alive.status).toBe(200);
      expect(child.exitCode).toBeNull();
      const stderr = child.stderr.read()?.toString() || '';
      expect(stderr).not.toContain('ERR_HTTP_HEADERS_SENT');
    } finally {
      bad.close();
    }
  }, 20000);
  it('sends security headers on every response class', async () => {
    child = spawnServer();
    await waitForServer(child);
    for (const path of ['/', '/products', '/robots.txt', '/definitely-not-here']) {
      const r = await fetch(`${BASE}${path}`, { redirect: 'manual' });
      expect(r.headers.get('content-security-policy'), path).toContain("default-src 'self'");
      expect(r.headers.get('strict-transport-security'), path).toMatch(/max-age=\d+/);
      expect(r.headers.get('x-content-type-options'), path).toBe('nosniff');
      expect(r.headers.get('x-frame-options'), path).toBe('DENY');
    }
  }, 20000);

  it('returns a real 404 with a branded page for unknown routes', async () => {
    child = spawnServer();
    await waitForServer(child);
    const r = await fetch(`${BASE}/nonexistent-seo-audit-404`);
    expect(r.status).toBe(404);
    expect(r.headers.get('x-robots-tag')).toBe('noindex');
    const html = await r.text();
    expect(html).toContain('404');
    expect(html).toContain('Graphene Security');
    expect(html).toContain('noindex');
    for (const href of ['/', '/products', '/flash-service', '/contact-us']) expect(html).toContain(`href="${href}"`);
  }, 20000);
});

describe('server.js source invariants', () => {
  const src = readFileSync(join(ROOT, 'server.js'), 'utf8');
  it('routes through the tested policy module and never hand-rolls a 200 shell for unknown paths', () => {
    expect(src).toContain("from './server/requestPolicy.js'");
    expect(src).toContain('resolveResponse(');
    expect(src).toContain('securityHeaders(');
  });
  it('the www → non-www and trailing-slash 301s are preserved', () => {
    expect(src).toContain("host.startsWith('www.')");
    expect(src).toMatch(/endsWith\('\/'\)/);
  });
});
