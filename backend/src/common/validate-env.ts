/**
 * Fail-fast environment validation run at startup.
 *
 * In production a missing critical secret should crash the process immediately
 * with a clear message rather than surfacing later as an opaque auth or
 * database error. Outside production we only warn, so local development and
 * tests are not blocked by an incomplete `.env`.
 */
const REQUIRED_IN_PRODUCTION = [
  'BETTER_AUTH_SECRET',
  'DB_PASSWORD',
  'DB_NAME',
  'STRIPE_SECRET_KEY',
  'STRIPE_WEBHOOK_SECRET',
  'STRIPE_PREMIUM_PRICE_ID',
] as const;

export function validateEnv(): void {
  const missing = REQUIRED_IN_PRODUCTION.filter(
    (key) => !process.env[key] || process.env[key]?.trim() === '',
  );

  if (missing.length === 0) return;

  const message = `Missing required environment variable(s): ${missing.join(', ')}`;

  if (process.env.NODE_ENV === 'production') {
    throw new Error(message);
  }

  console.warn(
    `[env] ${message} — continuing because NODE_ENV is not production.`,
  );
}
