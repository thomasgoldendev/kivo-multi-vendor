/** Store fields needed to determine an active sale and discounted price. */
export interface StoreSaleInfo {
  saleEnabled: boolean;
  saleDiscountPercent: number;
  saleEndsAt: Date | null;
}

/** A store sale is active when enabled, has a positive discount, and has not expired. */
export function isSaleActive(
  store: StoreSaleInfo | undefined | null,
  now: Date = new Date(),
): boolean {
  return Boolean(
    store?.saleEnabled &&
    store.saleDiscountPercent > 0 &&
    (!store.saleEndsAt || store.saleEndsAt > now),
  );
}

/**
 * The effective unit price for a product: the discounted price when the
 * owning store has an active sale, otherwise the displayPrice unchanged.
 * Rounded to two decimal places.
 */
export function computeUnitPrice(
  displayPrice: number,
  store: StoreSaleInfo | undefined | null,
  now: Date = new Date(),
): number {
  if (!isSaleActive(store, now)) return displayPrice;
  return (
    Math.round(displayPrice * (1 - store!.saleDiscountPercent / 100) * 100) /
    100
  );
}
