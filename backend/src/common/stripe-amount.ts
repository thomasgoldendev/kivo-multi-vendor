/**
 * Stripe accounts cannot settle in TND, so prices are stored and displayed in
 * TND but charged in USD. The conversion rate is configurable via the
 * `TND_TO_USD_RATE` env var and defaults to 1 (test mode: the TND figure is
 * charged as the same number of USD). Set it to a realistic rate (e.g. 0.32)
 * for production-like amounts.
 */
const DEFAULT_TND_TO_USD_RATE = 1;

export function tndToUsdRate(): number {
  const raw = Number(process.env.TND_TO_USD_RATE);
  return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_TND_TO_USD_RATE;
}

/**
 * Converts a TND amount to the integer USD minor unit (cents) Stripe charges in,
 * applying the configured TND→USD rate. USD is a two-decimal currency, so the
 * result is rounded to whole cents.
 */
export function tndToStripeUsdMinor(
  amountTnd: number,
  rate: number = tndToUsdRate(),
): number {
  if (!Number.isFinite(amountTnd) || amountTnd < 0) {
    throw new Error(`Invalid TND amount: ${amountTnd}`);
  }
  if (!Number.isFinite(rate) || rate <= 0) {
    throw new Error(`Invalid TND→USD rate: ${rate}`);
  }
  return Math.round(amountTnd * rate * 100);
}
