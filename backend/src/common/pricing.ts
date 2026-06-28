/** Sale settings for a single sale source (a product or a store). */
export interface SaleInfo {
  saleEnabled: boolean;
  saleDiscountPercent: number;
  saleEndsAt: Date | null;
}

/** Backwards-compatible alias (a store sale is just a SaleInfo). */
export type StoreSaleInfo = SaleInfo;

/** A sale is active when enabled, has a positive discount, and has not expired. */
export function isSaleActive(
  sale: SaleInfo | undefined | null,
  now: Date = new Date(),
): boolean {
  return Boolean(
    sale?.saleEnabled &&
    sale.saleDiscountPercent > 0 &&
    (!sale.saleEndsAt || sale.saleEndsAt > now),
  );
}

/** The discount percent of a sale if it is active, otherwise 0. */
function activeDiscount(sale: SaleInfo | undefined | null, now: Date): number {
  return isSaleActive(sale, now) ? sale!.saleDiscountPercent : 0;
}

/**
 * The effective unit price for a product, applying best-price-wins across the
 * product's own sale and its owning store's sale: the larger active discount is
 * used (the lower price); discounts never stack. Rounded to two decimal places.
 */
export function computeUnitPrice(
  displayPrice: number,
  productSale: SaleInfo | undefined | null,
  storeSale: SaleInfo | undefined | null,
  now: Date = new Date(),
): number {
  const discount = Math.max(
    activeDiscount(productSale, now),
    activeDiscount(storeSale, now),
  );
  if (discount <= 0) return displayPrice;
  return Math.round(displayPrice * (1 - discount / 100) * 100) / 100;
}
