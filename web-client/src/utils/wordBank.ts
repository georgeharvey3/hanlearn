/**
 * The rules of the word bank on /add-words: which words it covers, and which
 * words a search finds.
 */
import { Word } from '../types/models';
import { isNewWord } from './directions';
import { ALL_LISTS_ID, DEFAULT_LIST_ID } from './activeList';
import { isNumbered, toneNumbers } from './pinyinMarks';
import { searchKind } from './searchQuery';
import { SearchMode } from './searchMode';
// The dictionary search itself, so the bank obeys the same rule (#643).
import {
  createEnglishIndex,
  createSearchIndex,
  EnglishIndex,
  SearchIndex,
  searchDictionary,
} from '../../../functions/src/dictionarySearch';

/**
 * A word due within this many days shows no characters, pinyin or meaning on
 * the word bank until the learner taps it. Seeing a word just before the test
 * asks it primes the answer, and the scheduler then records a recall that was
 * not real. Two days covers today and tomorrow.
 */
const COVER_WITHIN_DAYS = 2;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole days from today to the due date: 0 today, negative when overdue. */
function daysUntilDue(dueDate: string, today: Date = new Date()): number {
  const [y, m, d] = dueDate.replace(/\//g, '-').split('-').map(Number);
  const midnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((new Date(y, m - 1, d).getTime() - midnight.getTime()) / DAY_MS);
}

/**
 * Whether the bank covers the word. A new word is exempt: the learner just
 * added it, and the introduction before its first test shows it anyway.
 */
export function isCovered(word: Word, today: Date = new Date()): boolean {
  if (!word.due_date || isNewWord(word)) return false;
  return daysUntilDue(word.due_date, today) < COVER_WITHIN_DAYS;
}

/** The bank as the dictionary search reads it: one entry for each word. */
export interface BankIndex {
  words: Word[];
  index: SearchIndex;
  english: EnglishIndex;
}

/**
 * Index the words of the bank for the dictionary search. The entry id is the
 * place of the word in the bank, and the pinyin is numbered, as in CC-CEDICT.
 */
export function indexBank(words: Word[]): BankIndex {
  const entries = words.map((w, id) => {
    const pinyin = isNumbered(w.pinyin) ? w.pinyin : toneNumbers(w.pinyin);
    return {
      id,
      simp: w.simp,
      trad: w.trad,
      pinyin: pinyin.replace(/ü/g, 'u:').replace(/Ü/g, 'U:'),
      meaning: w.ammended_meaning || w.meaning,
    };
  });
  return { words, index: createSearchIndex(entries), english: createEnglishIndex(entries) };
}

/**
 * The bank words that match the search text, by the rule of the dictionary
 * search and in its order, so the bank and the dictionary give the same
 * matches. A covered word matches a search in hanzi or pinyin, and its row
 * stays covered: the learner typed the word, so the match tells them nothing.
 * It does not match an English search, because the match would give its
 * meaning.
 */
export function searchBank(
  bank: BankIndex,
  query: string,
  charSet: 'simp' | 'trad',
  mode: SearchMode,
  today: Date = new Date(),
): Word[] {
  const search = mode === 'english' ? { mode, english: bank.english } : { mode };
  const byMeaning = mode === 'english' && searchKind(query.trim()) === 'latin';
  return searchDictionary(bank.index, query, charSet, search, Infinity)
    .map((entry) => bank.words[entry.id])
    .filter((w) => !byMeaning || !isCovered(w, today));
}

/**
 * Whether the bank holds a dictionary entry. One set of characters can be
 * several entries (好 hǎo and 好 hào), so the pinyin must match too.
 */
export function findInBank(entry: Word, bank: Word[]): Word | undefined {
  return bank.find(
    (w) => w.id === entry.id || (w.simp === entry.simp && w.pinyin === entry.pinyin),
  );
}

export const isInBank = (entry: Word, bank: Word[]): boolean => !!findInBank(entry, bank);

/**
 * Whether taking the word out of the active list deletes it with its schedule:
 * no other list holds it, or the view is all lists, where removal takes the
 * word out of every list.
 */
export function removalDeletes(word: Word, activeListId: string): boolean {
  if (activeListId === ALL_LISTS_ID) return true;
  return listIdsOf(word).every((id) => id === activeListId);
}

/** The lists that hold a word. A word built without them is in General. */
export function listIdsOf(word: Word): string[] {
  return word.listIds?.length ? word.listIds : [DEFAULT_LIST_ID];
}
