import { computeUnitPrice, isSaleActive, type SaleInfo } from './pricing';

const NOW = new Date('2026-06-01T00:00:00Z');
const PAST = new Date('2026-05-01T00:00:00Z');
const FUTURE = new Date('2026-07-01T00:00:00Z');

const inactive: SaleInfo = {
  saleEnabled: false,
  saleDiscountPercent: 0,
  saleEndsAt: null,
};
const sale = (percent: number, endsAt: Date | null = null): SaleInfo => ({
  saleEnabled: true,
  saleDiscountPercent: percent,
  saleEndsAt: endsAt,
});

describe('computeUnitPrice — best-price-wins across product and store sales', () => {
  it('returns the display price when neither sale is active', () => {
    expect(computeUnitPrice(100, inactive, inactive, NOW)).toBe(100);
    expect(computeUnitPrice(100, null, null, NOW)).toBe(100);
  });

  it('applies a product-only sale', () => {
    expect(computeUnitPrice(100, sale(25), inactive, NOW)).toBe(75);
  });

  it('applies a store-only sale', () => {
    expect(computeUnitPrice(100, inactive, sale(40), NOW)).toBe(60);
  });

  it('applies the larger discount when both sales are active (store wins)', () => {
    expect(computeUnitPrice(100, sale(25), sale(40), NOW)).toBe(60);
  });

  it('applies the larger discount when both sales are active (product wins)', () => {
    expect(computeUnitPrice(100, sale(50), sale(40), NOW)).toBe(50);
  });

  it('never stacks discounts', () => {
    // 20% + 30% would be 44% off (56) if stacked; best-price-wins gives 30% (70)
    expect(computeUnitPrice(100, sale(20), sale(30), NOW)).toBe(70);
  });

  it('ignores an expired product sale and falls back to the store sale', () => {
    expect(computeUnitPrice(100, sale(50, PAST), sale(40, FUTURE), NOW)).toBe(
      60,
    );
  });

  it('ignores an expired store sale', () => {
    expect(computeUnitPrice(100, inactive, sale(40, PAST), NOW)).toBe(100);
  });

  it('treats a disabled or zero-percent sale as inactive', () => {
    expect(
      computeUnitPrice(100, { ...sale(30), saleEnabled: false }, inactive, NOW),
    ).toBe(100);
    expect(computeUnitPrice(100, sale(0), inactive, NOW)).toBe(100);
  });

  it('rounds the discounted price to two decimals', () => {
    // 19.99 * 0.85 = 16.9915 -> 16.99
    expect(computeUnitPrice(19.99, sale(15), inactive, NOW)).toBe(16.99);
  });
});

describe('isSaleActive', () => {
  it('is true for an enabled, positive, unexpired sale', () => {
    expect(isSaleActive(sale(10), NOW)).toBe(true);
    expect(isSaleActive(sale(10, FUTURE), NOW)).toBe(true);
  });

  it('is false when disabled, zero-percent, expired, or missing', () => {
    expect(isSaleActive({ ...sale(10), saleEnabled: false }, NOW)).toBe(false);
    expect(isSaleActive(sale(0), NOW)).toBe(false);
    expect(isSaleActive(sale(10, PAST), NOW)).toBe(false);
    expect(isSaleActive(null, NOW)).toBe(false);
  });
});
