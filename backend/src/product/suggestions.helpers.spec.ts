import {
  cosineSimilarity,
  extractSignificantTerms,
  topSimilar,
  toVector,
} from './suggestions.helpers';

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

describe('cosineSimilarity', () => {
  it('returns 1 for identical vectors', () => {
    expect(cosineSimilarity([1, 2, 3], [1, 2, 3])).toBeCloseTo(1);
  });

  it('returns 0 for orthogonal vectors', () => {
    expect(cosineSimilarity([1, 0], [0, 1])).toBeCloseTo(0);
  });

  it('is scale-invariant (direction, not magnitude)', () => {
    expect(cosineSimilarity([1, 1], [3, 3])).toBeCloseTo(1);
  });

  it('returns 0 on a length mismatch or a zero vector', () => {
    expect(cosineSimilarity([1, 2, 3], [1, 2])).toBe(0);
    expect(cosineSimilarity([0, 0], [1, 1])).toBe(0);
  });
});

describe('toVector', () => {
  it('returns the array for a non-empty numeric array', () => {
    expect(toVector([0.1, 0.2])).toEqual([0.1, 0.2]);
  });

  it('returns null for a non-array, an empty array, or non-numeric entries', () => {
    expect(toVector(null)).toBeNull();
    expect(toVector('nope')).toBeNull();
    expect(toVector([])).toBeNull();
    expect(toVector([1, 'x', 3])).toBeNull();
  });
});

describe('topSimilar', () => {
  const target = [1, 0];
  const candidates = [
    { vector: [1, 0], item: 'same' }, // sim 1
    { vector: [0.9, 0.1], item: 'close' }, // high
    { vector: [0, 1], item: 'orthogonal' }, // sim 0
  ];

  it('ranks by similarity descending and applies the floor', () => {
    expect(topSimilar(target, candidates, 0.5, 10)).toEqual(['same', 'close']);
  });

  it('caps the result at the limit', () => {
    expect(topSimilar(target, candidates, 0, 1)).toEqual(['same']);
  });
});
