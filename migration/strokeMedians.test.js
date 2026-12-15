import { describe, it, expect } from 'vitest';
import { endsOf, fallbackMedians, simplifyMedian } from './strokeMedians';

describe('simplifyMedian', () => {
  it('keeps the first and the last point exactly', () => {
    expect(simplifyMedian([[10, 20], [12, 21], [400, 25]], 16)).toEqual([10, 20, 400, 25]);
  });

  it('drops a point near the line between its neighbours', () => {
    expect(simplifyMedian([[0, 0], [100, 5], [200, 0]], 16)).toEqual([0, 0, 200, 0]);
  });

  it('keeps the corner of a bent stroke', () => {
    // 𠃍: across, then down.
    expect(simplifyMedian([[0, 0], [100, 0], [200, 0], [200, 100], [200, 200]], 16)).toEqual([
      0, 0, 200, 0, 200, 200,
    ]);
  });

  it('keeps a stroke of one point', () => {
    expect(simplifyMedian([[5, 6]], 16)).toEqual([5, 6]);
  });
});

describe('endsOf', () => {
  it('gives the first and the last point of each stroke', () => {
    expect(endsOf([[0, 0, 200, 0, 200, 200], [5, 6]])).toEqual([
      [0, 0, 200, 200],
      [5, 6, 5, 6],
    ]);
  });
});

describe('fallbackMedians', () => {
  const reference = { 中: [[0, 0, 10, 10]] };

  it('leaves out a character of the reference', () => {
    expect(fallbackMedians([{ 中: [[[1, 1], [2, 2]]] }], reference)).toEqual({});
  });

  it('takes the medians of the first set that has the character', () => {
    const sets = [
      { 椏: [[[0, 0], [100, 0]]] },
      { 椏: [[[5, 5], [9, 9]]], 蘓: [[[0, 0], [0, 100]]] },
    ];
    expect(fallbackMedians(sets, reference)).toEqual({
      椏: [[0, 0, 100, 0]],
      蘓: [[0, 0, 0, 100]],
    });
  });

  it('simplifies each median and keeps its ends', () => {
    const sets = [{ 一: [[[0, 0], [50, 3], [100, 0]]] }];
    expect(fallbackMedians(sets, reference)).toEqual({ 一: [[0, 0, 100, 0]] });
  });
});
