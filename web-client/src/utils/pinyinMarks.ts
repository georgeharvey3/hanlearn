import { convert, pinyin } from 'pinyin-pro';

/**
 * A full-width mark is as wide as a character, so it takes no space at either
 * side. The Chinese ellipsis (……) is one of them.
 */
const SPACE_AROUND_FULL_WIDTH = / *([\u2026\u3000-\u303f\uff00-\uffef]) */g;
const SPACE_BEFORE_CLOSING = / +(?=[”’,.!?;:)])/g;
const SPACE_AFTER_OPENING = /([“‘(]) +/g;

/**
 * The pinyin line of an example sentence, in tone marks (#492).
 *
 * Pass the simplified text: pinyin-pro misreads many traditional characters,
 * common ones too (們 reads "mén", 嗎 "má"). It reads each character in its
 * context, which the CC-CEDICT pinyin of each segment does not. It also puts
 * a space at each side of a punctuation mark, which this removes.
 */
export function sentencePinyin(simplified: string): string {
  return pinyin(simplified, { nonZh: 'consecutive' })
    .replace(/ {2,}/g, ' ')
    .replace(SPACE_AROUND_FULL_WIDTH, '$1')
    .replace(SPACE_BEFORE_CLOSING, '')
    .replace(SPACE_AFTER_OPENING, '$1')
    .trim();
}

/**
 * Write numbered pinyin with tone marks: "tu2 shu1 guan3" reads "tú shū guǎn".
 *
 * The dictionary stores tone numbers, which is also what the learner types.
 * A reveal shows the marks, because that is how pinyin is read. CC-CEDICT
 * writes ü as "u:", and a neutral tone as 5, which has no mark.
 */
export function toneMarks(numbered: string): string {
  const plain = dropNeutralTone(numbered).replace(/u:/gi, 'v');
  return convert(plain, { format: 'numToSymbol' });
}

/**
 * Remove the number of each neutral tone: "peng2 you0" reads "peng2 you".
 *
 * The learner may write a neutral tone as 0, 5, or no number. CC-CEDICT writes
 * 5, and speech recognition gives 0. Only a digit that follows a letter is a
 * tone, so a 0 or 5 elsewhere stays.
 */
export function dropNeutralTone(numbered: string): string {
  return numbered.replace(/([a-zü:v])[05]/gi, '$1');
}

/** One syllable of an attempt, and whether its tone is the wrong one. */
export interface SyllableCheck {
  syllable: string;
  wrongTone: boolean;
}

const SYLLABLE = /[a-zü:v]+[0-5]?/gi;

/**
 * Mark the syllables of an attempt whose tone differs from the answer.
 *
 * The engine calls an attempt "Incorrect tones" when only its numbers are
 * wrong, so the letters line up one to one. A neutral tone may be typed as 0
 * or 5, or left bare. The learner may leave out the spaces, so the syllables
 * are read by their tone numbers rather than split on spaces.
 */
export function checkTones(attempt: string, answer: string): SyllableCheck[] {
  const tone = (s: string) => (/[1-4]$/.test(s) ? s.slice(-1) : '');
  const typed = attempt.trim().match(SYLLABLE) ?? [];
  const expected = answer.trim().match(SYLLABLE) ?? [];
  return typed.map((syllable, i) => ({
    syllable,
    wrongTone: expected[i] !== undefined && tone(syllable) !== tone(expected[i]),
  }));
}

/**
 * The way the app writes pinyin: with tone marks ("tú shū guǎn"), or with
 * tone numbers ("tu2 shu1 guan3"). A setting, kept on the device.
 */
export type PinyinStyle = 'marks' | 'numbers';

const PINYIN_STYLE_KEY = 'pinyinStyle';

export const getPinyinStyle = (): PinyinStyle => {
  try {
    return localStorage.getItem(PINYIN_STYLE_KEY) === 'numbers' ? 'numbers' : 'marks';
  } catch {
    return 'marks';
  }
};

export const setPinyinStyle = (style: PinyinStyle): void => {
  localStorage.setItem(PINYIN_STYLE_KEY, style);
};

// A tone number follows a letter: "ni3", "lu:4". A digit after a space, as in
// "3 gè", is a number in the sentence.
const NUMBERED = /[a-zü:][0-5](?![0-9])/i;

/** Whether the text writes its tones as numbers. */
export const isNumbered = (text: string): boolean => NUMBERED.test(text);

// The combining marks of the four tones, in NFD.
const TONE_OF_MARK: Record<string, number> = {
  '\u0304': 1,
  '\u0301': 2,
  '\u030c': 3,
  '\u0300': 4,
};

const INITIALS = [
  '',
  'b',
  'p',
  'm',
  'f',
  'd',
  't',
  'n',
  'l',
  'g',
  'k',
  'h',
  'j',
  'q',
  'x',
  'zh',
  'ch',
  'sh',
  'r',
  'z',
  'c',
  's',
  'y',
  'w',
];
const FINALS = [
  'a',
  'o',
  'e',
  'ai',
  'ei',
  'ao',
  'ou',
  'an',
  'en',
  'ang',
  'eng',
  'ong',
  'er',
  'i',
  'ia',
  'ie',
  'iao',
  'iu',
  'ian',
  'in',
  'iang',
  'ing',
  'iong',
  'u',
  'ua',
  'uo',
  'uai',
  'ui',
  'uan',
  'un',
  'uang',
  'ueng',
  'ue',
  'v',
  've',
  'van',
  'vn',
];
// Every initial with every final: more than Mandarin has, which is no harm
// for splitting a word that is already pinyin.
const SYLLABLES = new Set(INITIALS.flatMap((i) => FINALS.map((f) => i + f)));
const LONGEST = 6;

/** One letter of a word: its text without a tone mark, and its tone. */
interface Letter {
  text: string;
  key: string;
  tone: number;
}

const lettersOf = (word: string): Letter[] => {
  const letters: Letter[] = [];
  for (const char of word.normalize('NFD')) {
    const tone = TONE_OF_MARK[char];
    const last = letters[letters.length - 1];
    if (tone !== undefined && last) last.tone = tone;
    else if (char === '\u0308' && last) {
      last.text = `${last.text}\u0308`.normalize('NFC');
      last.key = 'v';
    } else letters.push({ text: char, key: char.toLowerCase(), tone: 0 });
  }
  return letters;
};

/**
 * Split the letters into syllables, the longest first, with an erhua "r" on
 * a syllable when the rest splits no other way. Null if it does not split.
 */
const splitSyllables = (key: string, from = 0): number[] | null => {
  if (from === key.length) return [];
  for (let end = Math.min(key.length, from + LONGEST); end > from; end--) {
    if (!SYLLABLES.has(key.slice(from, end))) continue;
    const rest = splitSyllables(key, end);
    if (rest) return [end, ...rest];
    if (key[end] === 'r') {
      const afterR = splitSyllables(key, end + 1);
      if (afterR) return [end + 1, ...afterR];
    }
  }
  return null;
};

const numberWord = (word: string): string => {
  const letters = lettersOf(word);
  if (!letters.some((l) => l.tone)) return word;
  const ends = splitSyllables(letters.map((l) => l.key).join(''));
  if (!ends) return word;
  let start = 0;
  return ends
    .map((end) => {
      const syllable = letters.slice(start, end);
      start = end;
      const tone = syllable.find((l) => l.tone)?.tone;
      return syllable.map((l) => l.text).join('') + (tone ?? '');
    })
    .join('');
};

/**
 * Write pinyin with tone marks as tone numbers: "péngyou" reads "peng2you".
 *
 * A neutral tone has no number, as in toneMarks. A word that is not pinyin,
 * an English word in a sentence, stays as it is.
 */
export function toneNumbers(marked: string): string {
  return marked
    .normalize('NFC')
    .replace(/[A-Za-z\u00c0-\u024f]+/g, numberWord)
    .replace(/(\d)['’](?=[A-Za-z\u00c0-\u024f])/g, '$1');
}

/**
 * Pinyin as the learner's setting writes it, from either form: the numbered
 * pinyin of the dictionary, or the marked pinyin of a sentence or a chengyu.
 * Every pinyin that the app shows goes through this.
 */
export function formatPinyin(text: string, style: PinyinStyle = getPinyinStyle()): string {
  if (!text) return text;
  const numbered = isNumbered(text);
  if (style === 'marks') return numbered ? toneMarks(text) : text;
  if (!numbered) return toneNumbers(text);
  return dropNeutralTone(text)
    .replace(/u:/g, 'ü')
    .replace(/U:/g, 'Ü')
    .replace(/([A-Za-z])v(?=[1-4])/g, '$1ü');
}
