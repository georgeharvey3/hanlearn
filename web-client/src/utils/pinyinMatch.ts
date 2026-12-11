/**
 * The pinyin rules of the word bank filter. They give the same answers as the
 * dictionary search in functions/src/dictionarySearch.ts: tones count when
 * the query gives them, and a query ü only matches ü.
 */

/** One syllable: its letters, with ü as v, and its tone, 5 for neutral. */
export interface Syllable {
  letters: string;
  tone: number;
}

/**
 * A tone in the query. A tone mark gives the tone of the syllable that holds
 * the letter at `at`; a tone digit gives the tone of the syllable that ends
 * just before `at`.
 */
interface ToneOfQuery {
  at: number;
  tone: number;
  digit: boolean;
}

/** A run of the query read as pinyin. */
export interface PinyinQuery {
  /** The letters with ü as v, with no spaces or apostrophes. */
  letters: string;
  tones: ToneOfQuery[];
}

const MARKS: Record<string, number> = { '\u0304': 1, '\u0301': 2, '\u030c': 3, '\u0300': 4 };

/** A bare u also matches ü, because phone keyboards hide ü. */
export const foldV = (letters: string) => letters.replace(/v/g, 'u');

/** The syllables of a tone-marked pinyin such as "tú shū guǎn" or "nǚ". */
export function syllablesOf(pinyin: string): Syllable[] {
  const syllables: Syllable[] = [];
  for (const token of pinyin.normalize('NFD').toLowerCase().split(/\s+/)) {
    let letters = '';
    let tone = 5;
    for (const char of token) {
      if (/[a-z]/.test(char)) letters += char;
      else if (char === '\u0308' && letters.endsWith('u')) letters = `${letters.slice(0, -1)}v`;
      else if (MARKS[char]) tone = MARKS[char];
    }
    if (letters) syllables.push({ letters, tone });
  }
  return syllables;
}

/**
 * Read a query as pinyin: ü, v and u: are one letter, 5 and 0 are the neutral
 * tone, and spaces, apostrophes and case do not count. Null when the query
 * holds anything else.
 */
export function readPinyin(query: string): PinyinQuery | null {
  const text = query.normalize('NFC').toLowerCase().replace(/u:/g, 'v').replace(/ü/g, 'v');
  let letters = '';
  const tones: ToneOfQuery[] = [];
  for (const char of text) {
    if (char === ' ' || char === "'" || char === '’') continue;
    const [base, ...marks] = Array.from(char.normalize('NFD'));
    const mark = marks.find((m) => MARKS[m]);
    if (/[a-z]/.test(base) && mark) {
      tones.push({ at: letters.length, tone: MARKS[mark], digit: false });
      letters += marks.includes('\u0308') && base === 'u' ? 'v' : base;
    } else if (/[a-z]/.test(char)) {
      letters += char;
    } else if (/[0-5]/.test(char)) {
      const last = tones[tones.length - 1];
      if (!letters || (last?.digit && last.at === letters.length)) return null;
      tones.push({ at: letters.length, tone: char === '0' ? 5 : Number(char), digit: true });
    } else {
      return null;
    }
  }
  return letters ? { letters, tones } : null;
}

/** Whether the syllables agree with the tones and the ü of a query. */
export function agrees(syllables: Syllable[], query: PinyinQuery): boolean {
  const spelled = syllables.map((s) => s.letters).join('');
  for (let i = 0; i < query.letters.length; i++) {
    if (query.letters[i] === 'v' && spelled[i] !== 'v') return false;
  }
  return query.tones.every(({ at, tone, digit }) => {
    let start = 0;
    for (const syllable of syllables) {
      const end = start + syllable.letters.length;
      const holds = digit ? end === at : at >= start && at < end;
      if (holds) return syllable.tone === tone;
      start = end;
    }
    return false;
  });
}

/**
 * The ends of the syllable runs from `at` that a pinyin query matches:
 * whole syllables, or, when `partial`, a run that stops inside its last
 * syllable (end -1 marks that the match stops there).
 */
export function runEnds(
  syllables: Syllable[],
  at: number,
  query: PinyinQuery,
  partial: boolean,
): number[] {
  const key = foldV(query.letters);
  const ends: number[] = [];
  let spelled = '';
  for (let end = at + 1; end <= syllables.length; end++) {
    spelled += foldV(syllables[end - 1].letters);
    const taken = syllables.slice(at, end);
    if (spelled === key) {
      if (agrees(taken, query)) ends.push(end);
    } else if (partial && spelled.startsWith(key)) {
      if (agrees(taken, query)) ends.push(-1);
    }
    if (spelled.length >= key.length) break;
  }
  return ends;
}
