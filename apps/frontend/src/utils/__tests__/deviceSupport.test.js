import { describe, it, expect } from 'vitest';
import { DEVICE_SUPPORT_TIMELINE, getSupportInfo } from '../deviceSupport.js';

describe('deviceSupport', () => {
  it('maps every catalog base model to a support window', () => {
    const catalogModels = [
      '7', '7 Pro', '7a', '8', '8 Pro', '8a', 'Fold', '9', '9 Pro XL', '9a',
      '9 Pro Fold', '10', '10a', '10 Pro', '10 Pro XL', '10 Pro Fold',
      // Pixel 11 generation (2026)
      '11', '11 Pro', '11 Pro XL', '11 Pro Fold'
    ];
    for (const model of catalogModels) {
      const info = getSupportInfo(model);
      expect(info, `missing timeline for ${model}`).not.toBeNull();
      expect(info.supportEnd).toMatch(/^(October|May|August|June) \d{4}$/);
    }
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
  });

  it('returns null for unknown models and empty input', () => {
    expect(getSupportInfo('Pixel 6')).toBeNull();
    expect(getSupportInfo('')).toBeNull();
    expect(getSupportInfo(null)).toBeNull();
  });
});
