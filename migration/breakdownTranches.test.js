import { describe, it, expect } from 'vitest';
import { nextTranche, subtlexRanking, trancheInputs } from './breakdownTranches';

describe('nextTranche', () => {
  // 我 的 are in HSK, 糜 has no stroke data, 犭 has no CC-CEDICT entry.
  const base = {
    ranking: ['我', '的', '糜', '犭', '麼', '蔺', '饕', '餮'],
    strokeChars: new Set(['我', '的', '犭', '麼', '蔺', '藺', '饕', '餮']),
    cedictChars: new Set(['我', '的', '糜', '麼', '蔺', '藺', '饕', '餮']),
    cedictTrad: { 蔺: ['藺'] },
    covered: new Set(['我', '的']),
  };

  it('takes the next characters by rank that have stroke data and an entry, and no breakdown', () => {
    expect(nextTranche({ ...base, size: 2 }).heads).toEqual(['麼', '蔺']);
  });

  it('adds the traditional forms of each head that have stroke data and no breakdown', () => {
    expect(nextTranche({ ...base, size: 2 }).chars).toEqual(['麼', '蔺', '藺']);
  });

  it('skips the characters of the finished tranches', () => {
    const covered = new Set([...base.covered, '麼', '蔺', '藺']);
    expect(nextTranche({ ...base, covered, size: 2 }).heads).toEqual(['饕', '餮']);
  });

  it('gives a short tranche at the end of the ranking, then an empty one', () => {
    expect(nextTranche({ ...base, size: 10 }).heads).toEqual(['麼', '蔺', '饕', '餮']);
    const covered = new Set([...base.covered, '麼', '蔺', '藺', '饕', '餮']);
    expect(nextTranche({ ...base, covered, size: 10 })).toEqual({ heads: [], chars: [] });
  });

  it('does not take a traditional form again when it comes up in the ranking', () => {
    const ranking = ['蔺', '藺', '饕'];
    expect(nextTranche({ ...base, ranking, size: 2 })).toEqual({ heads: ['蔺', '饕'], chars: ['蔺', '藺', '饕'] });
  });
});

describe('subtlexRanking', () => {
  it('gives the characters of the list in its order, after the totals and the header', () => {
    const text = [
      '"Total character count: 46,841,097"',
      '"Context number: 6,243"',
      'Character\tCHRCount\tCHR/million',
      '我\t2058980\t43956.7',
      '的\t1762079\t37618.23',
      '',
    ].join('\n');
    expect(subtlexRanking(text)).toEqual(['我', '的']);
  });
});

describe('trancheInputs', () => {
  const tranches = [
    { heads: '麼蔺', chars: '麼蔺藺', finished: true },
    { heads: '饕', chars: '饕', finished: false },
  ];
  const cedictTrad = { 蔺: ['藺'], 饕: [] };

  it('gives the characters of the finished tranches, and the pairs of their traditional forms', () => {
    const { chars, tradForms } = trancheInputs(tranches, cedictTrad);
    expect(chars).toEqual(['麼', '蔺', '藺']);
    expect(tradForms).toEqual({ 蔺: new Set(['藺']) });
  });

  it('adds the open tranche for the review tools', () => {
    expect(trancheInputs(tranches, cedictTrad, { open: true }).chars).toEqual(['麼', '蔺', '藺', '饕']);
  });

  it('leaves out a traditional form that is not in the tranche', () => {
    const only = [{ heads: '蔺', chars: '蔺', finished: true }];
    expect(trancheInputs(only, cedictTrad).tradForms).toEqual({});
  });
});
