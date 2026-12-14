import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const robots = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'public', 'robots.txt'),
  'utf8'
);

// robots.txt policy. The private-route list is deliberately kept in step with
// src/utils/routePolicy.js (noindex) — a page disallowed here cannot be
// crawled to read its noindex, so both mechanisms cover the same routes.

const disallows = (group) => {
  // collect Disallow lines of the "User-agent: *" group (first group)
  const lines = robots.split('\n');
  const out = [];
  let inGroup = false;
  for (const line of lines) {
    const t = line.trim();
    if (/^User-agent:/i.test(t)) { inGroup = t.toLowerCase() === `user-agent: ${group}`.toLowerCase(); continue; }
    if (inGroup && /^Disallow:/i.test(t)) out.push(t.replace(/^Disallow:\s*/i, ''));
  }
  return out;
};

describe('robots.txt', () => {
  it('declares the sitemap on the canonical origin', () => {
    expect(robots).toMatch(/^Sitemap:\s*https:\/\/graphene-security\.com\/sitemap\.xml\s*$/m);
  });

  it('allows crawlers by default and never blocks JS/CSS or the whole API', () => {
    const d = disallows('*');
    expect(d).not.toContain('/');
    expect(d.some((p) => p.startsWith('/assets') || p === '/api/' || p === '/*.js')).toBe(false);
  });

  it('disallows every private/transactional route that routePolicy noindexes', () => {
    const d = disallows('*');
    // normalise for comparison: "/orders/" covers "/orders" and "/orders/x"
    const covers = (route) => d.some((p) => route === p.replace(/\/$/, '') || route.startsWith(p));
    for (const route of [
      '/admin', '/cart', '/checkout', '/order-confirmation/x', '/flash-order/success',
      '/login', '/register', '/forgot-password', '/reset-password', '/verify-email',
      '/search', '/profile', '/orders', '/orders/1', '/addresses', '/account/privacy',
      '/change-password', '/my-account/orders/1/return'
    ]) {
      expect(covers(route), `robots.txt does not cover ${route}`).toBe(true);
    }
  });

  it('owner policy (2026-12-14): AI crawlers, including training bots, stay ALLOWED', () => {
    for (const bot of ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-Web', 'PerplexityBot', 'Google-Extended', 'CCBot', 'Amazonbot', 'Applebot-Extended']) {
      const d = disallows(bot);
      expect(robots, `missing ${bot} group`).toMatch(new RegExp(`^User-agent:\\s*${bot}\\s*$`, 'im'));
      expect(d, `${bot} must not be blocked`).toEqual([]);
    }
    // And none of them is blocked via the wildcard group either
    expect(disallows('*')).not.toContain('/');
  });

  it('Googlebot and Bingbot are explicitly allowed', () => {
    expect(disallows('Googlebot')).toEqual([]);
    expect(disallows('Bingbot')).toEqual([]);
  });
});
