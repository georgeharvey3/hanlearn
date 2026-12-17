import { pinyin } from 'pinyin-pro';

/**
 * The rules of the tone picker (#630): a spoken pinyin answer gets its
 * syllables from the recognizer and its tones from the learner.
 *
 * The recognizer hears characters, not sounds, so the tones of their
 * dictionary pinyin are not the learner's. The picker drops them.
 */

/** A tone the learner tapped: 1 to 4, or 0 for the neutral tone. */
export type Tone = 0 | 1 | 2 | 3 | 4;

/** The tones of the picker, in the order of the buttons. */
export const TONES: readonly Tone[] = [1, 2, 3, 4, 0];

// The recognizer writes a number as a digit, and the learner said a word.
const NUMBER_WORDS = ['ling', 'yi', 'er', 'san', 'si', 'wu', 'liu', 'qi', 'ba', 'jiu', 'shi'];

/**
 * The syllables of a transcript, without tones: "东西" gives ["dong", "xi"].
 * A token that is not a syllable, such as punctuation, is left out.
 */
export function heardSyllables(transcript: string): string[] {
  return pinyin(transcript, { toneType: 'none', type: 'array', v: false })
    .flatMap((token) =>
      /^\d+$/.test(token)
        ? token.split('').map((digit) => NUMBER_WORDS[Number(digit)])
        : [token.toLowerCase()],
    )
    .filter((token) => /^[a-zü]+$/.test(token));
}

/** The syllables with the tones tapped so far; a syllable without a tap has no number. */
export function tonedText(syllables: readonly string[], taps: readonly (Tone | null)[]): string {
  return syllables.map((syllable, i) => `${syllable}${taps[i] ?? ''}`).join(' ');
}

/** The answer to send, in tone numbers, or '' while a syllable has no tone. */
export function toneAnswer(syllables: readonly string[], taps: readonly (Tone | null)[]): string {
  if (syllables.length === 0 || syllables.some((_, i) => taps[i] == null)) return '';
  return tonedText(syllables, taps);
}

/**
 * The picker after the learner corrects the letters of one heard syllable
 * (the recognizer heard "lin" for "ling"). The text may hold more than one
 * syllable, split on spaces: the first keeps the tone tapped on the old one,
 * and each other one has none. An empty text removes the syllable. A "v" is
 * a "ü", and a character that is not a letter is dropped, so a tone stays a
 * tap and never a typed number.
 */
export function editSyllable(
  syllables: readonly string[],
  taps: readonly (Tone | null)[],
  index: number,
  text: string,
): { syllables: string[]; taps: (Tone | null)[] } {
  const parts = text
    .toLowerCase()
    .replace(/v/g, 'ü')
    .split(/\s+/)
    .map((part) => part.replace(/[^a-zü]/g, ''))
    .filter((part) => part.length > 0);
  const tap = taps[index] ?? null;
  return {
    syllables: [...syllables.slice(0, index), ...parts, ...syllables.slice(index + 1)],
    taps: [
      ...taps.slice(0, index),
      ...parts.map((_, i) => (i === 0 ? tap : null)),
      ...taps.slice(index + 1),
    ],
  };
}
