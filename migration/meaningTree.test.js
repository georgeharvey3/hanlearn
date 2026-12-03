import { describe, it, expect } from 'vitest';
import { originGapsReport, parseCompound, parseSimplified, soundFar } from './meaningTree';

// The texts are recorded entries of wiktionary-glyphs.json.

describe('parseSimplified', () => {
  it('gives the traditional form and each replaced part', () => {
    expect(parseSimplified({ text: 'Simplified from 鷄 (奚 → 又 and 鳥 → 鸟)' })).toEqual({
      from: '鷄',
      replaced: { 奚: '又', 鳥: '鸟' },
    });
  });

  it('gives no replaced part for a change in words, and null for no note', () => {
    expect(parseSimplified({ text: 'Simplified from 漢 (elimination of right component to 又 (yòu))' })).toEqual({
      from: '漢',
      replaced: {},
    });
    expect(parseSimplified({ text: 'Pictogram (象形) – a tree.' })).toBeNull();
  });
});

describe('parseCompound', () => {
  it('reads the meaning part and the sound part of a phono-semantic compound', () => {
    const line = 'Phono-semantic compound (形聲 /形声, OC *tjews): semantic 灬 (“fire”) + phonetic 昭 (OC *tjew).';
    expect(parseCompound(line, true)).toEqual([
      { c: '灬', role: 'meaning' },
      { c: '昭', role: 'sound' },
    ]);
  });

  it('reads the parts of an ideogrammic compound, with an alternative form', () => {
    const line = 'Ideogrammic compound (會意 /会意): 十 (“ten”) + 又 or 寸 (“hand”) – ten chi is one zhang.';
    expect(parseCompound(line, false)).toEqual([
      { c: '十', alts: [], role: 'meaning' },
      { c: '又', alts: ['寸'], role: 'meaning' },
    ]);
  });
});

describe('soundFar', () => {
  it('is true only when the sound shares neither the initial nor the final', () => {
    expect(soundFar(['tā'], ['yě'])).toBe(true);
    expect(soundFar(['zhào'], ['dāo'])).toBe(false);
    expect(soundFar(['mā'], [])).toBe(false);
  });
});

describe('originGapsReport', () => {
  it('gives one row for each gap, with the number of characters it touches', () => {
    const report = originGapsReport([
      { type: 'no story', char: '宀', part: '宀', detail: '', chars: ['安', '字'] },
      { type: 'sound far', char: '他', part: '也', detail: 'tā vs yě', chars: ['他'] },
    ]);
    expect(report).toContain('| 2 | no story | 宀 | 宀 |  | 安 字 |');
    expect(report).toContain('| 1 | sound far | 他 | 也 | tā vs yě | 他 |');
  });
});
