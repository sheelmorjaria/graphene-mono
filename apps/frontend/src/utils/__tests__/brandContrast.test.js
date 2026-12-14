import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// WCAG 2.2 AA contrast for the brand palette (brief §15 / GS-037). The
// "muted" text token (#787878) failed AA on every dark surface (3.9–4.4:1),
// which Lighthouse surfaced on every page. This pins the tokens so they
// cannot silently drop below AA again.

const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'index.css'), 'utf8');

const token = (name) => {
  const m = css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!m) throw new Error(`token --color-${name} not found in index.css`);
  return m[1];
};

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const f = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
export const contrast = (fg, bg) => {
  const [a, b] = [luminance(fg), luminance(bg)];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
};

// Surfaces that body copy is rendered on
const DARK_SURFACES = ['bg-primary', 'bg-card', 'bg-elevated', 'bg-secondary'];

describe('brand palette contrast (WCAG 2.2 AA)', () => {
  it.each(['text-primary', 'text-secondary', 'text-muted'])('%s meets AA (4.5:1) on every dark surface', (fg) => {
    for (const bg of DARK_SURFACES) {
      const r = contrast(token(fg), token(bg));
      expect(r, `${fg} on ${bg} = ${r.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('muted text stays visibly quieter than secondary text (design intent)', () => {
    const muted = luminance(token('text-muted'));
    const secondary = luminance(token('text-secondary'));
    expect(muted).toBeLessThan(secondary * 0.8);
  });

  it('matrix/cyan accents used for emphasis meet AA on dark surfaces', () => {
    for (const fg of ['cyan-primary', 'matrix-primary']) {
      for (const bg of DARK_SURFACES) {
        expect(contrast(token(fg), token(bg)), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

describe('index.html', () => {
  const html = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'index.html'), 'utf8');
  it('does not block pinch-zoom (user-scalable=no / maximum-scale)', () => {
    // WCAG 1.4.4 Resize text — Lighthouse "meta-viewport" failed on this
    const viewport = html.match(/<meta[^>]*name="viewport"[^>]*>/)?.[0] || '';
    expect(viewport).not.toMatch(/user-scalable\s*=\s*no/i);
    expect(viewport).not.toMatch(/maximum-scale\s*=\s*([0-4](\.|\b))/i);
  });
});
