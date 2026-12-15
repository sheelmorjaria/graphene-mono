// Minimum guaranteed manufacturer security-update window for the devices we
// sell, keyed by the bare baseModel values used in the catalog ("7", "7 Pro",
// "Fold", "9 Pro Fold", ...). getSupportInfo also accepts "Pixel 7 Pro"
// style names for use outside the catalog.
//
// These are the OEM MINIMUM support-end months from the official GrapheneOS
// table (verified 2026-12-14):
//   https://grapheneos.org/faq#device-lifetime
// GrapheneOS ships updates for as long as Google ships device support code
// (firmware/drivers/HALs) — it cannot patch what the manufacturer stops
// fixing — so the honest customer-facing promise is the manufacturer's
// guaranteed minimum, in month precision (the source gives no day).
// Phones sometimes receive updates for longer; never plan around it.
//
// __tests__/deviceSupport.test.js pins every value to the official table.
// If GrapheneOS revises it, change both, with the date you verified it.

export const SUPPORT_SOURCE_URL = 'https://grapheneos.org/faq#device-lifetime';

// Customer-facing label. Deliberately NOT "GrapheneOS support ends": that
// over-promises a date GrapheneOS itself does not guarantee.
export const SUPPORT_LABEL = 'Minimum guaranteed manufacturer security updates until';

export const DEVICE_SUPPORT_TIMELINE = {
  '7': { launch: 2022, supportEnd: 'October 2027' },
  '7 Pro': { launch: 2022, supportEnd: 'October 2027' },
  '7a': { launch: 2023, supportEnd: 'May 2028' },

  '8': { launch: 2023, supportEnd: 'October 2030' },
  '8 Pro': { launch: 2023, supportEnd: 'October 2030' },
  '8a': { launch: 2024, supportEnd: 'May 2031' },

  '9': { launch: 2024, supportEnd: 'August 2031' },
  '9 Pro': { launch: 2024, supportEnd: 'August 2031' },
  '9 Pro XL': { launch: 2024, supportEnd: 'August 2031' },
  '9 Pro Fold': { launch: 2024, supportEnd: 'August 2031' },
  '9a': { launch: 2025, supportEnd: 'April 2032' },

  '10': { launch: 2025, supportEnd: 'August 2032' },
  '10 Pro': { launch: 2025, supportEnd: 'August 2032' },
  '10 Pro XL': { launch: 2025, supportEnd: 'August 2032' },
  '10 Pro Fold': { launch: 2025, supportEnd: 'October 2032' },
  '10a': { launch: 2026, supportEnd: 'March 2033' },

  // Pixel 11 generation (launched 20 Aug 2026, 7-year vendor window). Add
  // '11a' here when it launches — typically the following spring.
  '11': { launch: 2026, supportEnd: 'August 2033' },
  '11 Pro': { launch: 2026, supportEnd: 'August 2033' },
  '11 Pro XL': { launch: 2026, supportEnd: 'August 2033' },
  '11 Pro Fold': { launch: 2026, supportEnd: 'August 2033' },

  // Original Fold (2023, 5-year vendor window)
  'Fold': { launch: 2023, supportEnd: 'June 2028' }
};

// Accepts a bare baseModel ("9 Pro XL"), a full name ("Pixel 9 Pro XL") or a
// product name with a prefix ("GrapheneOS Pixel 9 Pro XL").
// Returns the canonical key form ("9 Pro XL" as stored in the timeline:
// prefix stripped, whitespace collapsed, original casing kept otherwise).
// Exported so the comparison table, structured data and image matcher can
// all agree on one identity for a model.
export const normalizeBaseModel = (model) => {
  if (!model) return '';
  return String(model)
    .replace(/^.*?\bPixel\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
};

// Whether GrapheneOS itself has a STABLE release for a device. This is a
// separate fact from the manufacturer window above: a device can have years
// of OEM firmware support left while GrapheneOS support is still classed
// experimental.
//
// Verified 2026-12-15 on grapheneos.org/faq: "GrapheneOS currently provides
// experimental support for the following devices: Pixel 11 Pro Fold (yogi),
// Pixel 11 Pro XL (kodiak), Pixel 11 Pro (grizzly), Pixel 11 (cubs)". Each is
// also labelled "(experimental)" on grapheneos.org/releases. Re-check both
// pages before changing this set.
export const SUPPORT_STATUS_STABLE = 'stable';
export const SUPPORT_STATUS_EXPERIMENTAL = 'experimental';

// Canonical keys (as in DEVICE_SUPPORT_TIMELINE) of experimental devices.
const EXPERIMENTAL_MODELS = new Set(['11', '11 Pro', '11 Pro XL', '11 Pro Fold']);

// 'stable' | 'experimental' | null (unknown device)
export const getSupportStatus = (model) => {
  const info = getSupportInfo(model);
  if (!info) return null;
  const key = Object.keys(DEVICE_SUPPORT_TIMELINE).find(
    (k) => k.toLowerCase() === normalizeBaseModel(model).toLowerCase()
  );
  return key && EXPERIMENTAL_MODELS.has(key) ? SUPPORT_STATUS_EXPERIMENTAL : SUPPORT_STATUS_STABLE;
};

export const isExperimentalDevice = (model) =>
  getSupportStatus(model) === SUPPORT_STATUS_EXPERIMENTAL;

// Customer-facing wording for an experimental device. Must not imply stable
// support, and must not overstate what "experimental" means.
export const EXPERIMENTAL_NOTICE =
  'GrapheneOS support for this model is currently classed as experimental by the GrapheneOS project. ' +
  'Stable release builds are available, but the device is not yet in their fully supported line-up. ' +
  'Buy only if you are comfortable running an experimental build.';

export const getSupportInfo = (model) => {
  if (!model) return null;
  // Everything up to and including "Pixel" is decoration; the key is what follows.
  const normalize = (m) =>
    String(m)
      .replace(/^.*?\bPixel\s+/i, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  const bare = normalize(model);
  if (!bare) return null;
  const entry = Object.entries(DEVICE_SUPPORT_TIMELINE).find(([key]) => normalize(key) === bare);
  return entry ? entry[1] : null;
};

const MONTH_ORDER = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// One clause per distinct support-end month, models that share it grouped:
// "Pixel 10, 10 Pro, 10 Pro XL August 2032". Newest window first.
export const describeSupportWindowGroups = () => {
  const groups = new Map(); // supportEnd -> [model keys]
  for (const [key, value] of Object.entries(DEVICE_SUPPORT_TIMELINE)) {
    if (!groups.has(value.supportEnd)) groups.set(value.supportEnd, []);
    groups.get(value.supportEnd).push(key);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => {
      const [am, ay] = [MONTH_ORDER.indexOf(a.split(' ')[0]), Number(a.split(' ')[1])];
      const [bm, by] = [MONTH_ORDER.indexOf(b.split(' ')[0]), Number(b.split(' ')[1])];
      return (by - ay) || (bm - am); // latest window first
    })
    .map(([end, keys]) => {
      const nonFold = keys.filter((k) => k !== 'Fold');
      const parts = [];
      if (nonFold.length) {
        const [first, ...rest] = nonFold;
        parts.push(`Pixel ${first}${rest.length ? `, ${rest.join(', ')}` : ''}`);
      }
      if (keys.includes('Fold')) parts.push('Pixel Fold');
      return `${parts.join(' and ')} ${end}`;
    });
};

// Why the date is a manufacturer minimum, not a GrapheneOS promise.
export const SUPPORT_WINDOW_INTRO =
  'GrapheneOS can only ship updates for as long as Google ships device support code ' +
  '(firmware, drivers and HALs) — it cannot patch what the manufacturer stops fixing. ' +
  'The minimum guaranteed manufacturer security-update window ends:';

// Prose for the FAQ's JSON-LD twin, generated from the table so the FAQ can
// never drift from the product pages.
export const describeSupportWindows = () =>
  `${SUPPORT_WINDOW_INTRO} ${describeSupportWindowGroups().join('; ')}. ` +
  'Phones sometimes receive updates for longer than the minimum, but it should not be planned around. ' +
  `Source: ${SUPPORT_SOURCE_URL}`;
