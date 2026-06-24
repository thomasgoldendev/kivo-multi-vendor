import { parseSuggestionResponse } from './suggestions.helpers';

/**
 * parseSuggestionResponse normalises the n8n workflow's structured output into
 * { betterDealId, alternativeIds } id-lists, or null when the response is not
 * usable (so the caller can fall back to the deterministic query). It is lenient
 * about individual ids (coerces / drops bad ones) but strict about the overall
 * shape.
 */
describe('parseSuggestionResponse', () => {
  it('extracts the better-deal id and alternative ids from a valid response', () => {
    const parsed = parseSuggestionResponse({
      betterDeal: 2,
      alternatives: [3, 4, 5],
    });

    expect(parsed).toEqual({ betterDealId: 2, alternativeIds: [3, 4, 5] });
  });

  it('keeps a null betterDeal as null', () => {
    const parsed = parseSuggestionResponse({
      betterDeal: null,
      alternatives: [3],
    });

    expect(parsed).toEqual({ betterDealId: null, alternativeIds: [3] });
  });

  it('unwraps a response nested under "output"', () => {
    const parsed = parseSuggestionResponse({
      output: { betterDeal: 9, alternatives: [] },
    });

    expect(parsed).toEqual({ betterDealId: 9, alternativeIds: [] });
  });

  it('coerces numeric-string ids and drops non-numeric ones', () => {
    const parsed = parseSuggestionResponse({
      betterDeal: '2',
      alternatives: ['3', 'x', 4, null],
    });

    expect(parsed).toEqual({ betterDealId: 2, alternativeIds: [3, 4] });
  });

  it('treats a non-numeric, non-null betterDeal as no deal', () => {
    const parsed = parseSuggestionResponse({
      betterDeal: 'nonsense',
      alternatives: [3],
    });

    expect(parsed).toEqual({ betterDealId: null, alternativeIds: [3] });
  });

  it('returns null when the shape is malformed', () => {
    expect(parseSuggestionResponse(null)).toBeNull();
    expect(parseSuggestionResponse('a string')).toBeNull();
    expect(parseSuggestionResponse({ foo: 'bar' })).toBeNull();
    expect(
      parseSuggestionResponse({ betterDeal: 1, alternatives: 'not-an-array' }),
    ).toBeNull();
  });
});
