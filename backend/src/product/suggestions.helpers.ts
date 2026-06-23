import {
  SIGNIFICANT_TERM_LIMIT,
  SIGNIFICANT_TERM_MIN_LENGTH,
} from './suggestions.constants';

/**
 * Extracts the significant match terms from a product name: lowercased
 * alphanumeric tokens, dropping ones shorter than the minimum length and
 * de-duplicating, capped at a fixed limit. Used to find the "same item"
 * across stores via name matching.
 */
export function extractSignificantTerms(name: string): string[] {
  const seen = new Set<string>();
  const terms: string[] = [];

  for (const token of name.toLowerCase().split(/[^a-z0-9]+/)) {
    if (token.length < SIGNIFICANT_TERM_MIN_LENGTH) continue;
    if (seen.has(token)) continue;
    seen.add(token);
    terms.push(token);
    if (terms.length >= SIGNIFICANT_TERM_LIMIT) break;
  }

  return terms;
}
