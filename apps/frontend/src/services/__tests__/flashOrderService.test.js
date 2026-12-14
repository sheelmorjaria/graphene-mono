import { describe, it, expect } from 'vitest';
import { SUPPORTED_PIXEL_MODELS } from '../flashOrderService';

// The <select> in FlashServiceForm is built from this list, and the backend
// rejects any model outside its own allow-list (flashOrderController +
// FlashOrder schema enum). The two must stay in lock-step: a model missing
// here cannot be ordered, and a model listed here but not there fails at
// checkout AFTER the customer has filled in the form.
describe('SUPPORTED_PIXEL_MODELS', () => {
  it('offers every Pixel 11 model', () => {
    const values = SUPPORTED_PIXEL_MODELS.map((m) => m.value);
    for (const model of ['Pixel 11', 'Pixel 11 Pro', 'Pixel 11 Pro XL', 'Pixel 11 Pro Fold']) {
      expect(values, `missing ${model}`).toContain(model);
    }
  });

  it('keeps every generation the store flashes (6a through 11)', () => {
    const values = SUPPORTED_PIXEL_MODELS.map((m) => m.value);
    for (const model of [
      'Pixel 6a',
      'Pixel 7', 'Pixel 7 Pro', 'Pixel 7a',
      'Pixel 8', 'Pixel 8 Pro', 'Pixel 8a',
      'Pixel Fold',
      'Pixel 9', 'Pixel 9 Pro XL', 'Pixel 9a',
      'Pixel 10', 'Pixel 10a', 'Pixel 10 Pro', 'Pixel 10 Pro XL', 'Pixel 10 Pro Fold'
    ]) {
      expect(values, `missing ${model}`).toContain(model);
    }
  });

  it('does not offer models that do not exist / are not flashed', () => {
    const values = SUPPORTED_PIXEL_MODELS.map((m) => m.value);
    expect(values).not.toContain('Pixel 11a');
    expect(values).not.toContain('Pixel 6');
    expect(values).not.toContain('Pixel 6 Pro');
  });

  it('has unique values and a label for each', () => {
    const values = SUPPORTED_PIXEL_MODELS.map((m) => m.value);
    expect(new Set(values).size).toBe(values.length);
    for (const m of SUPPORTED_PIXEL_MODELS) {
      expect(m.label, `label for ${m.value}`).toBeTruthy();
    }
  });
});
