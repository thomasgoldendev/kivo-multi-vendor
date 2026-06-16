import { tndToStripeUsdMinor, tndToUsdRate } from './stripe-amount';

describe('tndToStripeUsdMinor', () => {
  it('charges the TND figure as USD cents at the default 1:1 rate', () => {
    expect(tndToStripeUsdMinor(120)).toBe(12000);
  });

  it('rounds a fractional amount to whole cents', () => {
    // 12.345 TND * 1 * 100 = 1234.5 -> 1235 cents
    expect(tndToStripeUsdMinor(12.345)).toBe(1235);
    // 12.344 -> 1234.4 -> 1234
    expect(tndToStripeUsdMinor(12.344)).toBe(1234);
  });

  it('applies an explicit conversion rate', () => {
    // 100 TND at 0.32 USD/TND = 32.00 USD = 3200 cents
    expect(tndToStripeUsdMinor(100, 0.32)).toBe(3200);
  });

  it('handles floating point drift without over/undercharging', () => {
    expect(tndToStripeUsdMinor(0.3)).toBe(30);
  });

  it('returns 0 for a zero amount', () => {
    expect(tndToStripeUsdMinor(0)).toBe(0);
  });

  it('throws on negative amounts', () => {
    expect(() => tndToStripeUsdMinor(-1)).toThrow();
  });

  it('throws on non-finite amounts', () => {
    expect(() => tndToStripeUsdMinor(Number.NaN)).toThrow();
    expect(() => tndToStripeUsdMinor(Number.POSITIVE_INFINITY)).toThrow();
  });

  it('throws on a non-positive rate', () => {
    expect(() => tndToStripeUsdMinor(100, 0)).toThrow();
    expect(() => tndToStripeUsdMinor(100, -1)).toThrow();
  });
});

describe('tndToUsdRate', () => {
  const original = process.env.TND_TO_USD_RATE;
  afterEach(() => {
    if (original === undefined) delete process.env.TND_TO_USD_RATE;
    else process.env.TND_TO_USD_RATE = original;
  });

  it('defaults to 1 when the env var is unset', () => {
    delete process.env.TND_TO_USD_RATE;
    expect(tndToUsdRate()).toBe(1);
  });

  it('reads a valid rate from the env var', () => {
    process.env.TND_TO_USD_RATE = '0.32';
    expect(tndToUsdRate()).toBe(0.32);
  });

  it('falls back to 1 for an invalid or non-positive env value', () => {
    process.env.TND_TO_USD_RATE = 'not-a-number';
    expect(tndToUsdRate()).toBe(1);
    process.env.TND_TO_USD_RATE = '0';
    expect(tndToUsdRate()).toBe(1);
  });
});
