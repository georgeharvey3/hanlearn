import { describe, expect, it } from 'vitest';
import { meaningCheck, splitConflicts } from './storyCheck';

describe('splitConflicts', () => {
  it('gives no conflict when one split nests inside the other', () => {
    // 想: AnimCJK splits 相 into 木 and 目, Make Me a Hanzi keeps 相 whole.
    const animcjk = [
      { c: '木', s: [0, 1, 2, 3] },
      { c: '目', s: [4, 5, 6, 7, 8] },
      { c: '心', s: [9, 10, 11, 12] },
    ];
    const mmah = [
      { c: '相', s: [0, 1, 2, 3, 4, 5, 6, 7, 8] },
      { c: '心', s: [9, 10, 11, 12] },
    ];
    expect(splitConflicts(animcjk, mmah)).toEqual([]);
  });

  it('gives two parts whose strokes cross', () => {
    // 禸: AnimCJK gives 丄 the strokes 2 and 3, Make Me a Hanzi gives 厶 the strokes 3 and 4.
    const animcjk = [
      { c: '冂', s: [0, 1] },
      { c: '丄', s: [2, 3] },
    ];
    const mmah = [
      { c: '冂', s: [0, 1] },
      { c: '厶', s: [3, 4] },
    ];
    expect(splitConflicts(animcjk, mmah)).toEqual(['丄 [2,3] crosses 厶 [3,4]']);
  });

  it('gives one part name with other strokes', () => {
    const animcjk = [
      { c: '人', s: [0, 1] },
      { c: '月', s: [6, 7, 8, 9] },
    ];
    const mmah = [
      { c: '人', s: [4, 5] },
      { c: '月', s: [6, 7, 8, 9] },
    ];
    expect(splitConflicts(animcjk, mmah)).toEqual(['人 [0,1] in AnimCJK is 人 [4,5] in Make Me a Hanzi']);
  });
});

describe('meaningCheck', () => {
  it('passes a meaning word that shares a stem with the gloss', () => {
    const text = 'Phono-semantic compound: semantic 辵 (“walk”) + phonetic 咼.';
    expect(meaningCheck('Walking ⻌ for the meaning; 咼 gave the sound.', text)).toBeNull();
  });

  it('gives a meaning word that the gloss does not hold', () => {
    const text = 'Phono-semantic compound (形聲 /形声, OC *lja): semantic 彳 (“walk slowly”) + phonetic 余 (OC *la)';
    expect(meaningCheck('A step 彳 for the meaning; 余 gave the sound.', text)).toEqual({
      kind: 'gloss',
      part: '彳',
      word: 'A step',
      glosses: ['walk slowly'],
    });
  });

  it('gives a line that names no gloss of its semantic part', () => {
    const text = 'Phono-semantic compound (形聲 /形声, OC *zɯːŋ): semantic 尸 + phonetic 曾 (OC *ʔsɯːŋ, *zɯːŋ).';
    expect(meaningCheck('A body 尸 for the meaning; 曾 gave the sound.', text)).toEqual({
      kind: 'no gloss',
      part: '尸',
      word: 'A body',
      glosses: [],
    });
  });

  it('gives nothing for a story that names two parts', () => {
    const text = 'semantic 几 (“stool”) + semantic 夂 (“foot”)';
    expect(meaningCheck('A foot 夂 and a stool 几 for the meaning.', text)).toBeNull();
  });

  it('reads the gloss of the part that the story names, when the line names it', () => {
    const text = 'semantic 彳 (“walk”) + semantic 夂 (“foot”)';
    expect(meaningCheck('A walk 夂 for the meaning.', text)).toEqual({
      kind: 'gloss',
      part: '夂',
      word: 'A walk',
      glosses: ['foot'],
    });
  });

  it('gives nothing for a story outside the template', () => {
    expect(meaningCheck('A tree: trunk, branches and roots.', 'Pictogram (象形)')).toBeNull();
  });
});
