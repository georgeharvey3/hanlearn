/**
 * The HSK coverage of the learner's collection: how the words of each HSK
 * level split into the words not added and the words at each level from 1 to
 * 5. See "HSK coverage" in CONTEXT.md.
 */

import { Word } from '../types/models';

/** One word of the HSK index: dictionary id, simplified, pinyin, list position. */
export type HskIndexRow = [id: number, simp: string, pinyin: string, list: number];

/**
 * The HSK index that `npm run build:dict` writes to
 * `public/premade-lists/hsk-index.json` (see migration/hskIndex.js). Each row
 * names its premade list by its position in `lists`.
 */
export interface HskIndex {
  lists: { id: string; name: string }[];
  words: HskIndexRow[];
}

export interface HskLevelCoverage {
  /** The premade list of the HSK level, for example `hsk-3`. */
  listId: string;
  /** "HSK 3". Domain data, not copy. */
  name: string;
  total: number;
  notAdded: number;
  /** The words of the HSK level in the collection, by their level 1 to 5. */
  levels: Record<number, number>;
}

/** One premade list of the HSK index: `hsk-3`, "HSK 3". */
export type HskList = HskIndex['lists'][number];

const formKey = (simp: string, pinyin: string) => `${simp} ${pinyin}`;

interface HskLookup {
  byId: Map<number, number>;
  byForm: Map<string, number>;
}

// `loadHskIndex` keeps one index object in memory, so its maps are built once.
const lookups = new WeakMap<HskIndex, HskLookup>();

const lookupOf = (index: HskIndex): HskLookup => {
  let lookup = lookups.get(index);
  if (!lookup) {
    lookup = { byId: new Map(), byForm: new Map() };
    index.words.forEach(([id, simp, pinyin], row) => {
      lookup!.byId.set(id, row);
      lookup!.byForm.set(formKey(simp, pinyin), row);
    });
    lookups.set(index, lookup);
  }
  return lookup;
};

/**
 * The HSK word that a word matches, as its row in the index, by the rule of
 * `findInBank`: the same id, or else the same simplified characters and
 * pinyin. `hskLevelOf` and `hskCoverage` both match by it, so the chip of the
 * word page and the coverage card never disagree.
 */
const hskRowOf = (index: HskIndex, word: Pick<Word, 'id' | 'simp' | 'pinyin'>): number | null => {
  const { byId, byForm } = lookupOf(index);
  return byId.get(word.id) ?? byForm.get(formKey(word.simp, word.pinyin)) ?? null;
};

/**
 * The HSK level of one word: the HSK list of the word that it matches. Null
 * for a word outside HSK. See "HSK level" in CONTEXT.md.
 */
export function hskLevelOf(
  index: HskIndex,
  word: Pick<Word, 'id' | 'simp' | 'pinyin'>,
): HskList | null {
  const row = hskRowOf(index, word);
  return row === null ? null : index.lists[index.words[row][3]];
}

/**
 * The coverage of each HSK level, in the order of the index. Each collection
 * word counts at the HSK word that it matches (`hskRowOf`), so a word added
 * by hand counts. When two words match one HSK word, the one with its id
 * counts.
 */
export function hskCoverage(index: HskIndex, words: Word[]): HskLevelCoverage[] {
  const held = new Map<number, Word>();
  for (const word of words) {
    const row = hskRowOf(index, word);
    if (row !== null && (!held.has(row) || index.words[row][0] === word.id)) held.set(row, word);
  }

  const coverage = index.lists.map((list) => ({
    listId: list.id,
    name: list.name,
    total: 0,
    notAdded: 0,
    levels: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } as Record<number, number>,
  }));

  index.words.forEach(([, , , list], row) => {
    const level = coverage[list];
    level.total += 1;
    const word = held.get(row);
    if (word) level.levels[word.level ?? 1] += 1;
    else level.notAdded += 1;
  });
  return coverage;
}
