/**
 * The rules of the word bank on /add-words: which words it covers, and which
 * words a search finds.
 */
import { Word } from '../types/models';
import { isNewWord } from './directions';
import { ALL_LISTS_ID, DEFAULT_LIST_ID } from './activeList';
import { PinyinQuery, readPinyin, runEnds, syllablesOf } from './pinyinMatch';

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

/** Lower case, with no tone marks and no spaces: "Tú shū" reads "tushu". */
const fold = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f\s]/g, '')
    .toLowerCase();

// The same ranges as searchQuery.ts.
const HAN_PART = /[㐀-䶿一-鿿豈-﫿]|[\ud840-\ud87f][\udc00-\udfff]/;
const PARTS = new RegExp(`${HAN_PART.source}|(?:(?!${HAN_PART.source})[^])+`, 'g');

type Part = { han: string } | { pinyin: PinyinQuery };

/** The parts of a query: each Han character, and each run of pinyin. */
function partsOf(query: string): Part[] | null {
  const parts: Part[] = [];
  for (const part of query.match(PARTS) ?? []) {
    if (HAN_PART.test(part)) {
      parts.push({ han: part });
    } else if (part.trim()) {
      const pinyin = readPinyin(part);
      if (!pinyin) return null;
      parts.push({ pinyin });
    }
  }
  return parts;
}

/**
 * Whether the parts match the word somewhere in it, by the rule of the
 * dictionary search: each character matches its own syllable, each run of
 * pinyin matches whole syllables, and the last run can stop inside one.
 * Tones count when the query gives them.
 */
function matchesParts(word: Word, parts: Part[]): boolean {
  const syllables = syllablesOf(word.pinyin);
  const fits = (chars: string[], at: number, i: number): boolean => {
    if (i === parts.length) return true;
    const part = parts[i];
    if ('han' in part) return chars[at] === part.han && fits(chars, at + 1, i + 1);
    const last = i === parts.length - 1;
    return runEnds(syllables, at, part.pinyin, last).some(
      (end) => end === -1 || fits(chars, end, i + 1),
    );
  };
  return [word.simp, word.trad].some((form) => {
    const chars = Array.from(form);
    if (chars.length !== syllables.length) return false;
    return chars.some((_, at) => fits(chars, at, 0));
  });
}

/**
 * Whether a bank word matches the search text, by characters, pinyin or
 * meaning. A covered word matches by its characters only: a match on its
 * pinyin or meaning would tell the learner what it is.
 */
export function matchesBank(word: Word, query: string, today: Date = new Date()): boolean {
  const q = query.trim();
  if (!q) return false;
  if (word.simp.includes(q) || word.trad.includes(q)) return true;
  if (isCovered(word, today)) return false;
  const folded = fold(q);
  if (fold(word.ammended_meaning || word.meaning).includes(folded)) return true;
  if (HAN_PART.test(q)) {
    const parts = partsOf(q);
    return !!parts && matchesParts(word, parts);
  }
  // A pinyin query with a tone obeys the tone, as the dictionary search does.
  const pinyin = readPinyin(q);
  if (pinyin && pinyin.tones.length > 0) return matchesParts(word, [{ pinyin }]);
  return fold(word.pinyin).includes(folded);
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
