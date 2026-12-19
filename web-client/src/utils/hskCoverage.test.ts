import { describe, it, expect } from 'vitest';

import { hskCoverage, hskLevelOf, type HskIndex } from './hskCoverage';
import { Word } from '../types/models';

const index: HskIndex = {
  lists: [
    { id: 'hsk-1', name: 'HSK 1' },
    { id: 'hsk-2', name: 'HSK 2' },
  ],
  words: [
    [1, '爱', 'ai4', 0],
    [2, '好', 'hao3', 0],
    [3, '安静', 'an1 jing4', 1],
    [4, '帮助', 'bang1 zhu4', 1],
  ],
};

const word = (id: number, simp: string, pinyin: string, level?: number): Word => ({
  id,
  simp,
  trad: simp,
  pinyin,
  meaning: 'meaning',
  level,
});

const none = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

describe('hskCoverage', () => {
  it('counts every word of a level as not added when the collection is empty', () => {
    expect(hskCoverage(index, [])).toEqual([
      { listId: 'hsk-1', name: 'HSK 1', total: 2, notAdded: 2, levels: none },
      { listId: 'hsk-2', name: 'HSK 2', total: 2, notAdded: 2, levels: none },
    ]);
  });

  it('counts each added word at its level', () => {
    const coverage = hskCoverage(index, [word(1, '爱', 'ai4', 3), word(3, '安静', 'an1 jing4', 5)]);
    expect(coverage[0]).toMatchObject({ notAdded: 1, levels: { ...none, 3: 1 } });
    expect(coverage[1]).toMatchObject({ notAdded: 1, levels: { ...none, 5: 1 } });
  });

  it('counts a word at each level from 1 to 5', () => {
    const big: HskIndex = {
      lists: [{ id: 'hsk-1', name: 'HSK 1' }],
      words: [1, 2, 3, 4, 5, 6].map((id) => [id, `字${id}`, `zi${id}`, 0]),
    };
    const words = [1, 2, 3, 4, 5].map((level) => word(level, `字${level}`, `zi${level}`, level));
    expect(hskCoverage(big, words)).toEqual([
      {
        listId: 'hsk-1',
        name: 'HSK 1',
        total: 6,
        notAdded: 1,
        levels: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 },
      },
    ]);
  });

  it('counts a word with no level at level 1', () => {
    const coverage = hskCoverage(index, [word(2, '好', 'hao3')]);
    expect(coverage[0].levels).toEqual({ ...none, 1: 1 });
  });

  it('counts a word added by hand: another id, the same characters and pinyin', () => {
    const coverage = hskCoverage(index, [word(900, '帮助', 'bang1 zhu4', 2)]);
    expect(coverage[1]).toMatchObject({ notAdded: 1, levels: { ...none, 2: 1 } });
  });

  it('does not count a word with the same characters and another pinyin', () => {
    const coverage = hskCoverage(index, [word(901, '好', 'hao4', 4)]);
    expect(coverage[0]).toMatchObject({ notAdded: 2, levels: none });
  });

  it('ignores a word outside HSK', () => {
    const coverage = hskCoverage(index, [word(902, '猫', 'mao1', 2)]);
    expect(coverage.map((c) => c.notAdded)).toEqual([2, 2]);
  });
});

describe('hskLevelOf', () => {
  it('gives the HSK level of the word with the same id', () => {
    expect(hskLevelOf(index, { id: 3, simp: '安静', pinyin: 'an1 jing4' })).toEqual({
      id: 'hsk-2',
      name: 'HSK 2',
    });
  });

  it('gives the HSK level of a word added by hand: the same characters and pinyin', () => {
    expect(hskLevelOf(index, { id: -5, simp: '爱', pinyin: 'ai4' })).toEqual({
      id: 'hsk-1',
      name: 'HSK 1',
    });
  });

  it('matches by id before the characters and pinyin', () => {
    expect(hskLevelOf(index, { id: 4, simp: '爱', pinyin: 'ai4' })).toEqual({
      id: 'hsk-2',
      name: 'HSK 2',
    });
  });

  it('gives no HSK level to the same characters with another pinyin', () => {
    expect(hskLevelOf(index, { id: 901, simp: '好', pinyin: 'hao4' })).toBeNull();
  });

  it('gives no HSK level to a word outside HSK', () => {
    expect(hskLevelOf(index, { id: 902, simp: '猫', pinyin: 'mao1' })).toBeNull();
  });
});

describe('hskCoverage and hskLevelOf', () => {
  it('agree on a word whose id and whose characters and pinyin name two HSK words', () => {
    // The id names 帮助 (HSK 2), the characters and pinyin name 爱 (HSK 1).
    const both = word(4, '爱', 'ai4', 3);
    expect(hskLevelOf(index, both)?.name).toBe('HSK 2');
    const coverage = hskCoverage(index, [both]);
    expect(coverage.map((c) => c.notAdded)).toEqual([2, 1]);
    expect(coverage[1].levels).toEqual({ ...none, 3: 1 });
  });

  it('counts an HSK word once when one word matches it by id and another by characters and pinyin', () => {
    const coverage = hskCoverage(index, [word(900, '爱', 'ai4', 2), word(1, '爱', 'ai4', 5)]);
    expect(coverage[0]).toMatchObject({ notAdded: 1, levels: { ...none, 5: 1 } });
  });
});
