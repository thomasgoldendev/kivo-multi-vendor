/** Maximum number of substitute "alternatives" returned for a product. */
export const SUGGESTION_MAX_ALTERNATIVES = 4;

/**
 * Timeout for the live n8n suggestion webhook call. The product page paints
 * instantly and only the suggestions box waits, so a few seconds is tolerable;
 * past this the request is aborted and the deterministic fallback is used.
 */
export const SUGGESTION_WEBHOOK_TIMEOUT_MS = 8000;
