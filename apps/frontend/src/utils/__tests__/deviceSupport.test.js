import { describe, it, expect } from 'vitest';
import {
  DEVICE_SUPPORT_TIMELINE,
  SUPPORT_SOURCE_URL,
  SUPPORT_LABEL,
  SUPPORT_WINDOW_INTRO,
  getSupportInfo,
  getSupportStatus,
  isExperimentalDevice,
  SUPPORT_STATUS_EXPERIMENTAL,
  SUPPORT_STATUS_STABLE,
  normalizeBaseModel,
  describeSupportWindows,
  describeSupportWindowGroups
} from '../deviceSupport.js';

// The one place the catalogue's support dates are pinned to the official
// source. These are customer-facing ("minimum guaranteed manufacturer
// security updates until …") and were wrong for five models until
// 2026-12-14 (10a, 10, 10 Pro, 10 Pro XL, 9a). If GrapheneOS revises the
// table, change it HERE, with the date you verified it.
const OFFICIAL = {
  // grapheneos.org/faq#device-lifetime — "OEM minimum support end"
  '7': 'October 2027',
  '7 Pro': 'October 2027',
  '7a': 'May 2028',
  '8': 'October 2030',
  '8 Pro': 'October 2030',
  '8a': 'May 2031',
  '9': 'August 2031',
  '9 Pro': 'August 2031',
  '9 Pro XL': 'August 2031',
  '9 Pro Fold': 'August 2031',
  '9a': 'April 2032',
  '10': 'August 2032',
  '10 Pro': 'August 2032',
  '10 Pro XL': 'August 2032',
  '10 Pro Fold': 'October 2032',
  '10a': 'March 2033',
  // Pixel 11 generation (launched 20 Aug 2026, 7-year vendor window). The
  // catalogue rows land with the Pixel 11 branch; if present they must be
  // right, so they are asserted for every catalogue entry below.
  '11': 'August 2033',
  '11 Pro': 'August 2033',
  '11 Pro XL': 'August 2033',
  '11 Pro Fold': 'August 2033',
  'Fold': 'June 2028'
};

describe('deviceSupport — support STATUS (stable vs experimental)', () => {
  // The manufacturer window (how long Google ships firmware) is a separate
  // fact from whether GrapheneOS itself has a stable release for the device.
  // Verified 2026-12-15 on grapheneos.org: every Pixel 11 model is listed
  // under "GrapheneOS currently provides EXPERIMENTAL support for the
  // following devices", and labelled "(experimental)" on /releases, even
  // though the device-lifetime table already carries their OEM window.
  it('Pixel 11 generation is experimental — never presented as stable', () => {
    for (const m of ['11', '11 Pro', '11 Pro XL', '11 Pro Fold', 'Pixel 11', 'PIXEL 11 PRO']) {
      expect(getSupportStatus(m), m).toBe(SUPPORT_STATUS_EXPERIMENTAL);
      expect(isExperimentalDevice(m), m).toBe(true);
    }
  });

  it('every other stocked model is stable', () => {
    for (const m of ['7', '7 Pro', '7a', '8', '8 Pro', '8a', 'Fold', '9', '9 Pro', '9 Pro XL', '9 Pro Fold', '9a', '10', '10 Pro', '10 Pro XL', '10 Pro Fold', '10a', 'Pixel 10 Pro Fold', '7A']) {
      expect(getSupportStatus(m), m).toBe(SUPPORT_STATUS_STABLE);
      expect(isExperimentalDevice(m), m).toBe(false);
    }
  });

  it('an experimental device still has a manufacturer window — the two facts are independent', () => {
    expect(getSupportStatus('Pixel 11')).toBe(SUPPORT_STATUS_EXPERIMENTAL);
    expect(getSupportInfo('Pixel 11').supportEnd).toBe('August 2033');
  });

  it('unknown devices have no status rather than defaulting to stable', () => {
    expect(getSupportStatus('Pixel 6')).toBeNull();
    expect(getSupportStatus('')).toBeNull();
    expect(getSupportStatus(null)).toBeNull();
    expect(isExperimentalDevice('Pixel 6')).toBe(false); // but not "experimental" either
  });

  it('normalizeBaseModel strips the "Pixel " prefix and case so "Pixel 11" and "11" are one key', () => {
    // Pixel 11 products were created with baseModel "Pixel 11 Pro XL"; every
    // other product uses the bare "9 Pro XL". One canonical form prevents
    // the comparison table / schema / matcher from treating them as different.
    expect(normalizeBaseModel('Pixel 11 Pro XL')).toBe('11 Pro XL');
    expect(normalizeBaseModel('11 Pro XL')).toBe('11 Pro XL');
    expect(normalizeBaseModel('9A')).toBe('9A');
    expect(normalizeBaseModel(' Pixel  10a ')).toBe('10a');
  });
});

describe('deviceSupport', () => {
  it('matches the official GrapheneOS device-lifetime table exactly', () => {
    // Every model the catalogue sells must be in the verified table, with
    // the exact official month.
    for (const key of Object.keys(DEVICE_SUPPORT_TIMELINE)) {
      expect(OFFICIAL[key], `catalogue entry "${key}" is not in the verified table`).toBeDefined();
      expect(DEVICE_SUPPORT_TIMELINE[key].supportEnd, `wrong support end for ${key}`).toBe(OFFICIAL[key]);
    }
    // And every model with a live catalogue page resolves (catches a model
    // being added to the shop without a timeline entry).
    for (const model of ['7', '7 Pro', '7a', '8', '8 Pro', '8a', 'Fold', '9', '9 Pro', '9 Pro XL', '9 Pro Fold', '9a', '10', '10 Pro', '10 Pro XL', '10 Pro Fold', '10a', '11', '11 Pro', '11 Pro XL', '11 Pro Fold']) {
      expect(getSupportInfo(model).supportEnd, model).toBe(OFFICIAL[model]);
    }
  });

  it('regression: the five values that were wrong before 2026-12-14', () => {
    expect(getSupportInfo('10a').supportEnd).toBe('March 2033');
    expect(getSupportInfo('10').supportEnd).toBe('August 2032');
    expect(getSupportInfo('10 Pro').supportEnd).toBe('August 2032');
    expect(getSupportInfo('10 Pro XL').supportEnd).toBe('August 2032');
    expect(getSupportInfo('9a').supportEnd).toBe('April 2032');
  });

  it('only ever states month precision — the official source gives no day', () => {
    for (const info of Object.values(DEVICE_SUPPORT_TIMELINE)) {
      expect(info.supportEnd).toMatch(/^[A-Z][a-z]+ \d{4}$/);
    }
  });

  it('cites the official source and uses minimum-guarantee wording', () => {
    expect(SUPPORT_SOURCE_URL).toBe('https://grapheneos.org/faq#device-lifetime');
    // Must not promise full GrapheneOS support beyond the OEM window
    expect(SUPPORT_LABEL).toMatch(/minimum guaranteed/i);
    expect(SUPPORT_LABEL).toMatch(/manufacturer/i);
    expect(SUPPORT_LABEL).not.toMatch(/grapheneos support ends/i);
  });

  it('Pixel 11 generation: launched 2026 with the 7-year window (August 2033)', () => {
    // Google commits 7 years of OS + security updates from the 20 Aug 2026
    // launch; GrapheneOS follows the full vendor window.
    for (const model of ['11', '11 Pro', '11 Pro XL', '11 Pro Fold']) {
      expect(getSupportInfo(model), model).toEqual({ launch: 2026, supportEnd: 'August 2033' });
    }
    // "Pixel 11 Pro XL" style names from the API resolve too
    expect(getSupportInfo('Pixel 11 Pro XL').supportEnd).toBe('August 2033');
    // Must not be confused with the Pixel 10 family (October 2032)
    expect(getSupportInfo('11 Pro').supportEnd).not.toBe(getSupportInfo('10 Pro').supportEnd);
  });

  it('matches case and spacing variants from the API ("7A", "9 pro xl")', () => {
    expect(getSupportInfo('7A').supportEnd).toBe('May 2028');
    expect(getSupportInfo('9 pro xl').supportEnd).toBe('August 2031');
    expect(getSupportInfo('Pixel 10 PRO Fold').supportEnd).toBe('October 2032');
  });

  it('accepts full "Pixel ..." names as well as bare base models', () => {
    expect(getSupportInfo('Pixel 9 Pro XL').supportEnd).toBe('August 2031');
    expect(getSupportInfo('9 Pro XL').supportEnd).toBe('August 2031');
    // Product names carry a prefix before "Pixel" — must still resolve
    expect(getSupportInfo('GrapheneOS Pixel 9 Pro').supportEnd).toBe('August 2031');
    expect(getSupportInfo('GrapheneOS Pixel Fold').supportEnd).toBe('June 2028');
  });

  it('returns null for unknown models and empty input', () => {
    expect(getSupportInfo('Pixel 6')).toBeNull();
    expect(getSupportInfo('')).toBeNull();
    expect(getSupportInfo(null)).toBeNull();
  });

  // The FAQ (visible copy AND its JSON-LD twin) states these dates in prose.
  // Generating the sentence from the table means the FAQ can never drift from
  // the product pages again — which is exactly how five dates went wrong.
  describe('describeSupportWindows', () => {
    it('is generated from the table, so it carries the corrected values', () => {
      const text = describeSupportWindows();
      expect(text).toContain('Pixel 10a March 2033');
      expect(text).toContain('Pixel 10, 10 Pro, 10 Pro XL August 2032');
      expect(text).toContain('Pixel 10 Pro Fold October 2032');
      expect(text).toContain('Pixel 9a April 2032');
      expect(text).not.toContain('10a) October 2032');
    });

    it('does not over-promise — says minimum guaranteed, names the manufacturer window', () => {
      const text = describeSupportWindows();
      expect(text).toMatch(/minimum guaranteed/i);
      expect(text).toMatch(/GrapheneOS can only ship updates for as long as Google/i);
      expect(text).toContain(SUPPORT_SOURCE_URL);
    });

    it('groups models that share a date and mentions every catalogue model', () => {
      const text = describeSupportWindows();
      for (const key of Object.keys(DEVICE_SUPPORT_TIMELINE)) {
        // Grouped form is "Pixel 7, 7 Pro" — check the model token is present
        // in the list of groups, not the literal "Pixel 7 Pro".
        const token = key === 'Fold' ? 'Pixel Fold' : key;
        expect(text, `missing ${key}`).toContain(token);
      }
      // Grouping is actually happening (not one clause per model)
      expect(text).toContain('Pixel 10, 10 Pro, 10 Pro XL August 2032');
      expect(text).toContain('Pixel 9, 9 Pro, 9 Pro XL, 9 Pro Fold August 2031');
    });

    it('exposes the groups and intro separately so the visible FAQ list and the prose agree', () => {
      const groups = describeSupportWindowGroups();
      expect(groups.length).toBeGreaterThan(5);
      expect(groups[0]).toMatch(/^Pixel /);          // newest window first
      expect(groups.every((g) => /\d{4}$/.test(g))).toBe(true); // each ends in a year
      // The prose is exactly intro + groups + caveats — no second copy of the dates
      const text = describeSupportWindows();
      for (const g of groups) expect(text).toContain(g);
      expect(text).toContain(SUPPORT_WINDOW_INTRO);
    });
  });
});
