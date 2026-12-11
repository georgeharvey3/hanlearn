import { describe, it, expect } from 'vitest';
import { indexBank, isCovered, isInBank, removalDeletes, searchBank } from './wordBank';
import { makeDirections } from './directions';
import { Word } from '../types/models';

const today = new Date(2026, 9, 23, 15, 0);

const word = (level: number, due: string): Word => ({
  id: 1,
  simp: '附近',
  trad: '附近',
  pinyin: 'fù jìn',
  meaning: 'nearby',
  level,
  due_date: due,
  directions: makeDirections(level, due),
});

describe('isCovered', () => {
  it('covers a word due today, tomorrow or overdue', () => {
    expect(isCovered(word(3, '2026/10/23'), today)).toBe(true);
    expect(isCovered(word(3, '2026/10/24'), today)).toBe(true);
    expect(isCovered(word(3, '2026/10/01'), today)).toBe(true);
  });

  it('shows a word due in 2 days or later', () => {
    expect(isCovered(word(3, '2026/10/25'), today)).toBe(false);
    expect(isCovered(word(5, '2027/01/10'), today)).toBe(false);
  });

  it('never covers a new word', () => {
    expect(isCovered(word(1, '2026/10/23'), today)).toBe(false);
  });

  it('shows a word with no due date', () => {
    expect(isCovered({ ...word(3, '2026/10/23'), due_date: undefined }, today)).toBe(false);
  });
});

describe('searchBank', () => {
  const w = (simp: string, trad: string, pinyin: string, meaning: string, id: number) => ({
    ...word(3, '2026/11/01'),
    id,
    simp,
    trad,
    pinyin,
    meaning,
  });
  const library = w('图书馆', '圖書館', 'tu2 shu1 guan3', 'library', 1);
  const book = w('书', '書', 'shu1', 'book', 2);
  const woman = w('女人', '女人', 'nǚ rén', 'woman', 3);
  const effort = w('努力', '努力', 'nu3 li4', 'great effort', 4);
  const bank = indexBank([library, book, woman, effort]);

  /** The simplified forms of the matches, in order. */
  const find = (query: string, mode: 'chinese' | 'english' = 'chinese', words = bank) =>
    searchBank(words, query, 'simp', mode, today).map((m) => m.simp);

  it('finds a word by the start of its characters, in either set', () => {
    expect(find('书')).toEqual(['书']);
    expect(find('圖書')).toEqual(['图书馆']);
    expect(find('馆')).toEqual([]);
  });

  it('finds a word by its pinyin, its initials, and its tones', () => {
    expect(find('tushu')).toEqual(['图书馆']);
    expect(find('tsg')).toEqual(['图书馆']);
    expect(find('shu1')).toEqual(['书']);
    expect(find('shu4')).toEqual([]);
    expect(find('nǚ')).toEqual(['女人']);
    expect(find('nu3')).toEqual(['女人', '努力']);
  });

  it('reads marked pinyin in the bank as well as numbered pinyin', () => {
    expect(find('nü3ren2')).toEqual(['女人']);
  });

  it('finds a word by hanzi and pinyin mixed, each in its place', () => {
    expect(find('图shu')).toEqual(['图书馆']);
    expect(find('tu书guan3')).toEqual(['图书馆']);
    expect(find('图shu4')).toEqual([]);
  });

  it('finds a word by its meaning in English mode only', () => {
    expect(find('library', 'english')).toEqual(['图书馆']);
    expect(find('effort', 'english')).toEqual(['努力']);
    expect(find('library')).toEqual([]);
  });

  it('finds a word due soon by hanzi or pinyin, never by its meaning', () => {
    const due = indexBank([{ ...library, due_date: '2026/10/24' }]);
    expect(find('图书', 'chinese', due)).toEqual(['图书馆']);
    expect(find('tushu', 'chinese', due)).toEqual(['图书馆']);
    expect(find('图shu', 'chinese', due)).toEqual(['图书馆']);
    expect(find('图书', 'english', due)).toEqual(['图书馆']);
    expect(find('library', 'english', due)).toEqual([]);
  });

  it('matches nothing on a blank query', () => {
    expect(find('  ')).toEqual([]);
  });
});

describe('isInBank', () => {
  const bank = [word(3, '2026/11/01')];

  it('knows a dictionary entry the bank already holds', () => {
    expect(isInBank({ ...bank[0], id: 77 }, bank)).toBe(true);
  });

  it('tells apart two entries with the same characters', () => {
    expect(isInBank({ ...bank[0], id: 77, pinyin: 'fù jin' }, bank)).toBe(false);
  });
});

describe('removalDeletes', () => {
  const word = { id: 1, simp: '朋友', trad: '朋友', pinyin: 'péngyou', meaning: 'friend' };

  it('does not delete a word that another list holds', () => {
    expect(removalDeletes({ ...word, listIds: ['default', 'hsk1'] }, 'hsk1')).toBe(false);
  });

  it('deletes a word that only the active list holds', () => {
    expect(removalDeletes({ ...word, listIds: ['hsk1'] }, 'hsk1')).toBe(true);
  });

  it('deletes a word from every list in the all-lists view', () => {
    expect(removalDeletes({ ...word, listIds: ['default', 'hsk1'] }, '__all__')).toBe(true);
  });
});
