/** Parsed id-lists from the n8n suggestion workflow's structured output. */
export interface ParsedSuggestionIds {
  betterDealId: number | null;
  alternativeIds: number[];
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : null;
}

/** Coerces a value into a positive integer product id, or null if it is not one. */
function toId(value: unknown): number | null {
  if (typeof value === 'number' && Number.isInteger(value) && value > 0) {
    return value;
  }
  if (typeof value === 'string' && /^\d+$/.test(value)) {
    const parsed = Number(value);
    return parsed > 0 ? parsed : null;
  }
  return null;
}

/**
 * Normalises the n8n suggestion workflow's structured output into id-lists.
 * Returns null when the overall shape is unusable (missing fields, alternatives
 * not an array, not an object) so the caller can fall back to the deterministic
 * query. Individual ids are coerced leniently: a non-numeric, non-null
 * betterDeal becomes null (no deal) and bad alternative ids are dropped.
 */
export function parseSuggestionResponse(
  raw: unknown,
): ParsedSuggestionIds | null {
  const root = asRecord(raw);
  if (!root) return null;

  // The workflow responds with the parsed object directly, but tolerate an
  // `output` wrapper in case the n8n response is shaped that way.
  const body = asRecord(root.output) ?? root;

  if (!('betterDeal' in body) || !('alternatives' in body)) return null;
  if (!Array.isArray(body.alternatives)) return null;

  const betterDealId = body.betterDeal === null ? null : toId(body.betterDeal);
  const alternativeIds = body.alternatives
    .map(toId)
    .filter((id): id is number => id !== null);

  return { betterDealId, alternativeIds };
}
