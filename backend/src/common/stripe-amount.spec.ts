import { toStripeMinorTND } from './stripe-amount';

describe('toStripeMinorTND', () => {
  it('converts whole dinars to millimes', () => {
    expect(toStripeMinorTND(120)).toBe(120000);
  });

  it('converts a three-decimal amount to its exact millime value', () => {
    expect(toStripeMinorTND(12.34)).toBe(12340);
  });

  it('rounds to the nearest multiple of 10 millimes (Stripe TND requirement)', () => {
    // 12.345 TND -> 12345 millimes -> rounded to 12350
    expect(toStripeMinorTND(12.345)).toBe(12350);
    // 12.344 TND -> 12344 millimes -> rounded to 12340
    expect(toStripeMinorTND(12.344)).toBe(12340);
  });

  it('handles floating point drift without over/undercharging', () => {
    // 0.1 + 0.2 style drift must not leak into the integer amount
    expect(toStripeMinorTND(0.3)).toBe(300);
  });

  it('returns 0 for a zero amount', () => {
    expect(toStripeMinorTND(0)).toBe(0);
  });

  it('throws on negative amounts', () => {
    expect(() => toStripeMinorTND(-1)).toThrow();
  });

  it('throws on non-finite amounts', () => {
    expect(() => toStripeMinorTND(Number.NaN)).toThrow();
    expect(() => toStripeMinorTND(Number.POSITIVE_INFINITY)).toThrow();
  });
});
