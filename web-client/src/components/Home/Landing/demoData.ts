// The words, the characters and the sentences that the demos of the landing
// page play with. They stand for a learner's own words, so they are data, not
// copy. The page always shows traditional characters. The pinyin is in tone
// marks, because the demos do not read the settings of the device.
//
// The breakdowns and the sentences are copies of the files that
// `npm run build:dict` writes. To change one, copy it again from there.

export type DemoCard =
  | { kind: 'flash'; q: string; answer: string; pinyin: string; due: string }
  | { kind: 'type'; q: string; answer: string; demo: string; due: string }
  | { kind: 'write'; q: string; answer: string; due: string };

/** The session of the Test phone. */
export const testCards: DemoCard[] = [
  { kind: 'flash', q: '學習', answer: 'to study', pinyin: 'xuéxí', due: '4 days' },
  { kind: 'type', q: '電腦', answer: 'diànnǎo', demo: 'dian4nao3', due: '6 days' },
  { kind: 'write', q: 'good', answer: '好', due: '3 days' },
];

/** When a missed card comes back. */
export const missedDue = '1 day';

/** A part of a demo character: `strokes` are its strokes in the character. */
export interface DemoPart {
  char: string;
  strokes: number[];
  meaning: string;
  pinyin?: string;
}

export interface DemoCharacter {
  char: string;
  parts: DemoPart[];
  story: string;
}

/** The characters of the breakdown phone. Each is the same in both character sets. */
export const demoCharacters: DemoCharacter[] = [
  {
    char: '明',
    parts: [
      { char: '日', strokes: [0, 1, 2, 3], meaning: 'sun', pinyin: 'rì' },
      { char: '月', strokes: [4, 5, 6, 7], meaning: 'moon', pinyin: 'yuè' },
    ],
    story: 'The sun 日 rising while the moon 月 is still up: dawn.',
  },
  {
    char: '好',
    parts: [
      { char: '女', strokes: [0, 1, 2], meaning: 'woman', pinyin: 'nǚ' },
      { char: '子', strokes: [3, 4, 5], meaning: 'child', pinyin: 'zi' },
    ],
    story: 'A woman 女 and a child 子.',
  },
  {
    char: '想',
    parts: [
      { char: '相', strokes: [0, 1, 2, 3, 4, 5, 6, 7, 8], meaning: 'each other', pinyin: 'xiāng' },
      { char: '心', strokes: [9, 10, 11, 12], meaning: 'heart', pinyin: 'xīn' },
    ],
    story: 'The heart 心 for the meaning; 相 gave the sound.',
  },
  {
    char: '休',
    parts: [
      { char: '亻', strokes: [0, 1], meaning: 'person' },
      { char: '木', strokes: [2, 3, 4, 5], meaning: 'tree', pinyin: 'mù' },
    ],
    story: 'A person 亻 leaning on a tree 木 to rest.',
  },
];

/** The sentence of the Comprehend demo (4c36a88b7e), split at its target word. */
export const comprehendDemo = {
  before: '他也',
  target: '學習',
  after: '漢語。',
  pinyin: 'tā yě xué xí Hàn yǔ',
  answer: '4c36a88b7e',
  options: [
    { id: '001e1306ab', english: 'He knows Chinese kung fu.' },
    { id: '4c36a88b7e', english: 'He studies Chinese as well.' },
    { id: '7f195c1a29', english: 'He writes Chinese characters very well.' },
    { id: '4b2869123f', english: 'He likes reading classic Chinese novels.' },
  ],
};

/** The sentence of the Compose demo (b2f15be7a5), with some of its false tiles. */
export const composeDemo = {
  english: 'Where did you study?',
  chinese: '你在哪裡學習？',
  pinyin: 'nǐ zài nǎ lǐ xué xí',
  tiles: ['在', '學', '那裡', '你', '席', '習', '哪裡', '再', '穴'],
  /** The tiles of the sentence, as indices, in the order the script places them. */
  solution: [3, 0, 6, 1, 5],
};
