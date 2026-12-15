import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync, statSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Google shows a site's favicon next to every search result. Until 2026-12-15
// the only icon declared was /vite.svg — the Vite build tool's default — so
// Google displayed the Vite lightning bolt for the store. These tests pin a
// compliant icon set so the default can never silently return.
//
// Google's favicon requirements: square, a multiple of 48px (48 minimum),
// reachable by Googlebot, and a stable URL. SVG is not reliably supported.

const PUBLIC = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'public');
const html = readFileSync(join(PUBLIC, '..', 'index.html'), 'utf8');

describe('index.html (static shell)', () => {
  it('does not hard-code a meta description (SEOWrapper owns it; two tags shipped before 2026-12-15)', () => {
    // strip comments so the explanatory note above is not mistaken for a tag
    const tagsOnly = html.replace(/<!--[\s\S]*?-->/g, '');
    expect(tagsOnly).not.toMatch(/<meta[^>]*name="description"/);
    expect(tagsOnly).not.toMatch(/<meta[^>]*property="og:description"/);
  });
});

describe('favicon set', () => {
  it('index.html declares a 48px-multiple PNG icon, an .ico fallback and an apple-touch-icon', () => {
    const icons = [...html.matchAll(/<link[^>]*rel="icon"[^>]*>/g)].map((m) => m[0]);
    expect(icons.length).toBeGreaterThan(0);
    // at least one PNG icon at a Google-compliant size
    const pngSizes = icons
      .filter((t) => t.includes('image/png'))
      .map((t) => Number((t.match(/sizes="(\d+)x\1"/) || [])[1]))
      .filter(Boolean);
    expect(pngSizes.some((s) => s >= 48 && s % 48 === 0)).toBe(true);
    expect(icons.some((t) => t.includes('/favicon.ico'))).toBe(true);
    expect(html).toMatch(/rel="apple-touch-icon"[^>]*href="\/apple-touch-icon\.png"/);
    expect(html).toMatch(/rel="manifest"[^>]*href="\/site\.webmanifest"/);
  });

  it('never references the default Vite logo', () => {
    expect(html).not.toContain('vite.svg');
    expect(existsSync(join(PUBLIC, 'vite.svg'))).toBe(false);
  });

  it('every declared icon file exists, is a real image, and is square at its declared size', () => {
    const pngs = [...html.matchAll(/sizes="(\d+)x\1"[^>]*href="([^"]+\.png)"/g)];
    expect(pngs.length).toBeGreaterThanOrEqual(4);
    for (const [, size, href] of pngs) {
      const file = join(PUBLIC, href.replace(/^\//, ''));
      expect(existsSync(file), href).toBe(true);
      const buf = readFileSync(file);
      // PNG signature + IHDR width/height
      expect(buf.subarray(1, 4).toString(), `${href} is a PNG`).toBe('PNG');
      const w = buf.readUInt32BE(16);
      const h = buf.readUInt32BE(20);
      expect([w, h], `${href} is square`).toEqual([Number(size), Number(size)]);
    }
  });

  it('favicon.ico exists at the root and is a valid ICO with multiple sizes', () => {
    const file = join(PUBLIC, 'favicon.ico');
    expect(existsSync(file)).toBe(true);
    const buf = readFileSync(file);
    expect(buf.readUInt16LE(0)).toBe(0); // reserved
    expect(buf.readUInt16LE(2)).toBe(1); // type: icon
    const count = buf.readUInt16LE(4);
    expect(count).toBeGreaterThanOrEqual(4);
    expect(statSync(file).size).toBeLessThan(100 * 1024);
  });

  it('the 512px master and web manifest exist and are well-formed', () => {
    expect(existsSync(join(PUBLIC, 'favicon-512x512.png'))).toBe(true);
    const manifest = JSON.parse(readFileSync(join(PUBLIC, 'site.webmanifest'), 'utf8'));
    expect(manifest.icons.some((i) => i.sizes === '512x512')).toBe(true);
    expect(manifest.icons.every((i) => existsSync(join(PUBLIC, i.src.replace(/^\//, ''))))).toBe(true);
  });
});
