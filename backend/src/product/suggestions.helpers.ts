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

/**
 * Coerces a stored JSON value into an embedding vector, or null when it is not
 * a non-empty array of finite numbers.
 */
export function toVector(value: unknown): number[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  if (!value.every((v) => typeof v === 'number' && Number.isFinite(v))) {
    return null;
  }
  return value as number[];
}

/**
 * Cosine similarity of two equal-length vectors, in [-1, 1]. Returns 0 on a
 * length mismatch or a zero-magnitude vector (no meaningful direction).
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;

  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }

  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

/**
 * Ranks candidates by cosine similarity to the target, drops anything below
 * the floor, sorts most-similar first and returns at most `limit` items.
 */
export function topSimilar<T>(
  target: number[],
  candidates: { vector: number[]; item: T }[],
  floor: number,
  limit: number,
): T[] {
  return candidates
    .map((c) => ({ item: c.item, score: cosineSimilarity(target, c.vector) }))
    .filter((c) => c.score >= floor)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((c) => c.item);
}
