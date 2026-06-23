import { extractSignificantTerms } from './suggestions.helpers';

describe('extractSignificantTerms', () => {
  it('splits a name into lowercase alphanumeric terms', () => {
    expect(extractSignificantTerms('Xbox Wireless Controller')).toEqual([
      'xbox',
      'wireless',
      'controller',
    ]);
  });

  it('drops tokens shorter than the minimum length', () => {
    // "a" and "v2" are too short; "pro" and "mouse" are kept.
    expect(extractSignificantTerms('a Pro Mouse v2')).toEqual(['pro', 'mouse']);
  });

  it('de-duplicates repeated terms', () => {
    expect(extractSignificantTerms('Red Red Bike Bike')).toEqual([
      'red',
      'bike',
    ]);
  });

  it('returns an empty array when no token is significant', () => {
    expect(extractSignificantTerms('a b c')).toEqual([]);
  });
});
