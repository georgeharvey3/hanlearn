/**
 * Tone sandhi: the tones a word takes in speech, which CC-CEDICT does not write.
 *
 * The dictionary gives each syllable its own tone, so 供不应求 reads
 * "gong1 bu4 ying4 qiu2", though it is said "gong1 bu2 ying4 qiu2". A learner
 * who types the spoken tone knows the word, so the grade accepts both.
 *
 * Three rules:
 * - 不 bu4 before a 4th tone is bu2 (不是 bu2 shi4).
 * - 一 yi1 before a 4th tone is yi2 (一样 yi2 yang4), and before a 1st, 2nd or
 *   3rd tone is yi4 (一起 yi4 qi3).
 * - A 3rd tone before a 3rd tone is a 2nd (你好 ni2 hao3). In a run of three or
 *   more, the spoken tones depend on how the run is grouped, so any 3rd tone
 *   but the last of the run may be a 2nd.
 *
 * The rules of 不 and 一 need the characters, since bu4 and yi1 are also 部 and
 * 医. When the characters and the syllables do not line up one to one (an erhua
 * 儿, a Latin letter), only the 3rd tone rule applies.
 */

const SYLLABLE = /[a-zü:v]+[0-5]?/gi;
const HAN = /[㐀-鿿豈-﫿]/g;

/** At most this many spellings, so a long chengyu cannot blow up. */
const MAX_VARIANTS = 64;

const toneOf = (syllable: string): number => {
  const last = syllable.slice(-1);
  return /[1-5]/.test(last) ? Number(last) : 5;
};

/**
 * The spellings of a numbered pinyin answer that the grade accepts: the answer
 * itself first, then each one with the spoken tones of sandhi.
 */
export function sandhiAnswers(answer: string, characters?: string | null): string[] {
  const tokens = Array.from(answer.matchAll(SYLLABLE), (m) => ({
    text: m[0],
    index: m.index ?? 0,
  }));
  const tones = tokens.map(({ text }) => toneOf(text));
  const hanzi = characters?.match(HAN) ?? [];
  const aligned = hanzi.length === tokens.length;

  const options: number[][] = tokens.map(({ text }, i) => {
    const tone = tones[i];
    const next = tones[i + 1];
    if (!/[1-4]$/.test(text) || next === undefined) return [tone];
    const base = text.slice(0, -1).toLowerCase();
    if (aligned && hanzi[i] === '不' && base === 'bu' && tone === 4 && next === 4) {
      return [4, 2];
    }
    if (aligned && hanzi[i] === '一' && base === 'yi' && tone === 1) {
      if (next === 4) return [1, 2];
      if (next >= 1 && next <= 3) return [1, 4];
    }
    if (tone === 3 && next === 3) return [3, 2];
    return [tone];
  });

  let variants: number[][] = [[]];
  for (const choice of options) {
    const grown: number[][] = [];
    for (const v of variants) for (const t of choice) grown.push([...v, t]);
    variants = grown.slice(0, MAX_VARIANTS);
  }

  return variants.map((chosen) => {
    let out = '';
    let at = 0;
    tokens.forEach(({ text, index }, i) => {
      out += answer.slice(at, index);
      out += chosen[i] === tones[i] ? text : text.slice(0, -1) + chosen[i];
      at = index + text.length;
    });
    return out + answer.slice(at);
  });
}
