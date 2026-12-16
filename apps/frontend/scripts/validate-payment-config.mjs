#!/usr/bin/env node
// Deployment configuration validation for the frontend build (Expanded
// Checkout plan §3 / BASE-06): a production build must not carry sandbox
// endpoints, test identifiers or unresolved example values. Exits 1 on error.
//
//   node scripts/validate-payment-config.mjs [--print]
//
// `--print` writes the redacted summary to stdout for the build log.

const EXAMPLE_ID = /^(test|your|sb-|example|xxx|placeholder|<)/i;

export const validatePaymentConfig = (env = process.env) => {
  const errors = [];
  const warnings = [];
  const api = env.VITE_API_BASE_URL || '';
  const productionApi = /graphene-security\.com/.test(api);
  const sdkEnv = (env.VITE_PAYPAL_SDK_ENV || '').toLowerCase();
  const clientId = env.VITE_PAYPAL_CLIENT_ID || '';

  if (productionApi) {
    if (!clientId || EXAMPLE_ID.test(clientId) || clientId.length < 20) errors.push('VITE_PAYPAL_CLIENT_ID is missing or looks like a test/example identifier in a production build');
    if (sdkEnv === 'sandbox') errors.push('VITE_PAYPAL_SDK_ENV=sandbox in a production build');
    if (env.VITE_PAYPAL_BUYER_COUNTRY_OVERRIDE) errors.push('VITE_PAYPAL_BUYER_COUNTRY_OVERRIDE must not be set in a production build');
  }
  if (sdkEnv && sdkEnv !== 'sandbox' && sdkEnv !== 'live') errors.push(`VITE_PAYPAL_SDK_ENV must be "sandbox" or "live" (got ${sdkEnv})`);
  if (!productionApi && sdkEnv === 'live') warnings.push('Live PayPal SDK environment pointed at a non-production API');

  return { ok: errors.length === 0, errors, warnings, productionApi, sdkEnv: sdkEnv || '(default: live host)' };
};

const isMain = typeof process !== 'undefined' && process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop());
if (isMain) {
  const result = validatePaymentConfig();
  if (process.argv.includes('--print')) console.log(`payment config: ${JSON.stringify({ ok: result.ok, productionApi: result.productionApi, sdkEnv: result.sdkEnv, errors: result.errors.length, warnings: result.warnings.length })}`);
  for (const w of result.warnings) console.warn(`⚠️  ${w}`);
  if (!result.ok) {
    for (const e of result.errors) console.error(`❌ ${e}`);
    process.exit(1);
  }
}
