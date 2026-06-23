/**
 * Tuning constants for product suggestions.
 *
 * A "better deal" must be cheaper than the viewed product by at least this
 * fraction, so a trivial price difference is not oversold as a deal (3%).
 */
export const SUGGESTION_MIN_PRICE_DELTA = 0.03;

/** Minimum length for a name token to be treated as a significant match term. */
export const SIGNIFICANT_TERM_MIN_LENGTH = 3;

/** Maximum number of significant terms used to match the same item. */
export const SIGNIFICANT_TERM_LIMIT = 5;
