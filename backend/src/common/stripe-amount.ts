/**
 * Converts a TND amount expressed in dinars (up to three decimal places) into the
 * integer minor unit Stripe charges in (millimes).
 *
 * TND is a three-decimal currency, so 1 dinar = 1000 millimes. Stripe additionally
 * requires TND charge amounts to be a multiple of 10 millimes, so the result is
 * rounded to the nearest 10. Rounding through integers first avoids floating-point
 * drift leaking into the amount actually charged.
 */
export function toStripeMinorTND(amount: number): number {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error(`Invalid TND amount: ${amount}`);
  }
  const millimes = Math.round(amount * 1000);
  return Math.round(millimes / 10) * 10;
}
