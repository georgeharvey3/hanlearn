import { describe, it, expect } from 'vitest';
import { buildMeaningTrees, originGapsReport, originOf, parseCompound, parseSimplified, soundFar, sourcesOf } from './meaningTree';

// The texts are recorded entries of wiktionary-glyphs.json.

describe('parseSimplified', () => {
  it('gives the traditional form and each replaced part', () => {
    expect(parseSimplified({ text: 'Simplified from 鷄 (奚 → 又 and 鳥 → 鸟)' })).toEqual({
      from: '鷄',
      replaced: { 奚: '又', 鳥: '鸟' },
      forms: ['又', '鸟'],
    });
  });

  it('gives no replaced part for a change in words, and null for no note', () => {
    expect(parseSimplified({ text: 'Simplified from 漢 (elimination of right component to 又 (yòu))' })).toEqual({
      from: '漢',
      replaced: {},
      forms: [],
    });
    expect(parseSimplified({ text: 'Pictogram (象形) – a tree.' })).toBeNull();
  });

  it('reads a note at the start of a later sentence of the first line', () => {
    expect(parseSimplified({ text: 'Variant of 聯. Simplified from 聯 (𢇇 → 关). Compare 関 from 關.' })).toEqual({
      from: '聯',
      replaced: { '𢇇': '关' },
      forms: ['关'],
    });
  });

  it('gives each form on the right of an arrow, an IDS too (#700)', () => {
    expect(parseSimplified({ text: 'Simplified from 醬 (將 → ⿰丬夕)' })).toMatchObject({
      replaced: { 將: '丬' },
      forms: ['丬', '夕'],
    });
    expect(parseSimplified({ text: 'Pictogram.\nAlso Simplified from 開.' })).toBeNull();
    expect(parseSimplified({ text: 'Considered a simplified form of 別.' })).toBeNull();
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

describe('originOf', () => {
  // 从 and 囗 have no glyph origin of their own on Wiktionary. Their pages
  // redirect to 從 and 國, the characters that are built from them.
  const glyphs = {
    从: { liushu: [], loan: false, text: '', redirects: ['從', '叢'] },
    從: { liushu: ['psc'], loan: false, text: 'Phono-semantic compound (形聲 /形声): semantic 辵 + phonetic 从.' },
    來: { liushu: ['p'], loan: false, text: 'Pictogram (象形) – a wheat plant.' },
    来: { liushu: [], loan: false, text: '', redirects: ['來'] },
    比: { liushu: ['ic'], loan: false, text: 'Ideogrammic compound (會意) – two people side by side.', section: true },
    // The Glyph origin section of 开 tells 幵, a character of the same shape.
    开: {
      liushu: ['ic'],
      loan: false,
      text: 'Ideogrammic compound (會意): 干 + 干 (“trunk”).\nAlso Simplified from 開 (門 → ∅).',
      redirects: ['開'],
      section: true,
    },
    // A cliff, and also the simplified form of 厰, a variant of 廠.
    厂: { liushu: ['p'], loan: false, text: 'Simplified from 厰 (敞 → ∅).\nPictogram (象形) – a cliff face.', redirects: ['廠'], section: true },
    開: { liushu: ['ic'], loan: false, text: 'Ideogrammic compound (會意 /会意): 門 (“door”) + 一 + 廾 (“a pair of hands”).' },
    虫: { liushu: ['p'], loan: false, text: 'Pictogram (象形): a snake.', redirects: ['蟲'], section: true },
    蟲: { liushu: ['ic'], loan: false, text: 'Ideogrammic compound (會意 /会意): Triplication of 虫 (“snake; insect”).' },
    龙: { liushu: [], loan: false, text: 'Simplified from 𢅛, a variant form of 龍.', redirects: ['龍'], section: true },
    龍: { liushu: ['p'], loan: false, text: 'Pictogram (象形) – a sacred composite creature.' },
    // An ancient form of 草: its page redirects there.
    屮: { liushu: ['p'], loan: false, text: 'Pictogram (象形): A sprouting plant.', redirects: ['草'], section: true },
    草: { liushu: ['psc'], loan: false, text: 'Phono-semantic compound (形聲 /形声): semantic 艸 + phonetic 早.' },
    白: { liushu: ['p'], loan: false, text: 'Two theories:\n*pictogram (象形) of an acorn.\n*A human head.' },
    亼: {
      liushu: ['ic'],
      loan: false,
      text: 'Ideogrammic compound (會意 /会意): 入 + 一. To gather from three sides.\nOtherwise, it\'s an open mouth 口 reversed upside-down.',
    },
    体: { liushu: ['ic', 'psc'], loan: false, text: 'Ideogrammic compound (會意 /会意): 亻 (“person”) + 本 (“basis”).' },
    品: { liushu: ['ic'], loan: false, text: 'Ideogrammic compound (會意 /会意): Triplication of 口, representing various objects.' },
    乐: { liushu: [], loan: false, text: 'Unorthodox variant Simplified from 樂 found in a moveable type copy.' },
    樂: { liushu: ['ic'], loan: false, text: 'Ideogrammic compound (會意 /会意): 絲 (“string”) + 木 (“wood”).' },
    专: { liushu: [], loan: false, text: 'From cursive script of 專.', section: true },
    專: { liushu: ['p'], loan: false, text: 'Pictogram (象形): a hand turning a spindle.' },
    磊: { liushu: [], loan: false, text: 'Triplication of 石 (“stone”).' },
    侠: { liushu: [], loan: false, text: '', redirects: ['俠'] },
    俠: { liushu: [], loan: false, text: '' },
    宮: { liushu: ['ic'], loan: false, text: 'Ideogrammic compound (會意 /会意): 宀 + 呂.' },
    攸: {
      liushu: ['ic'],
      loan: false,
      text: 'Ideogrammic compound (會意 /会意): 人 + 攴. There are two possible explanations:',
    },
  };
  const entries = new Map([
    ['从', { etymology: { type: 'ideographic', hint: 'Two people 人, one following the other' } }],
    ['炸', { etymology: { type: 'ideographic', hint: 'A sudden 乍 flame 火; 乍 also provides the pronunciation' } }],
    ['侠', { etymology: { type: 'pictophonetic', semantic: '亻', phonetic: '夹', hint: 'person' } }],
  ]);
  const tradForms = { 开: new Set(['開']), 虫: new Set(['蟲']), 龙: new Set(['龍']), 厂: new Set(['廠']) };
  const src = sourcesOf({ index: {}, glyphs, entries, strokeCounts: {}, tradForms });

  it('takes no origin from a redirect to a character that is built from it', () => {
    expect(originOf('从', src).simplifiedFrom).toBeUndefined();
  });

  it('takes the origin of a redirect to a character that is not built from it', () => {
    expect(originOf('来', src)).toMatchObject({ kind: 'picture', simplifiedFrom: '來' });
  });

  it('takes the paired simplification of a section for a whole character, and its own origin for a part', () => {
    expect(originOf('开', src)).toMatchObject({ simplifiedFrom: '開' });
    expect(originOf('开', src, new Set(), true).simplifiedFrom).toBeUndefined();
  });

  it('gives a picture with rival readings as disputed', () => {
    expect(originOf('白', src)).toMatchObject({ kind: 'contested', parts: [] });
  });

  it('gives a compound with a whole other origin as disputed', () => {
    expect(originOf('亼', src)).toMatchObject({ kind: 'contested', parts: [] });
  });

  it('splits a compound whose parts are agreed but not what they show, and asks for no story', () => {
    const origin = originOf('攸', src);
    expect(origin.parts.map((p) => p.c)).toEqual(['人', '攴']);
    expect(origin.storyMissing).toBeUndefined();
  });

  it('reads the parts of an entry tagged both ways from a line with no roles', () => {
    expect(originOf('体', src).parts.map((p) => p.c)).toEqual(['亻', '本']);
  });

  it('repeats a part that the line multiplies', () => {
    expect(originOf('品', src).parts.map((p) => p.c)).toEqual(['口', '口', '口']);
  });

  it('reads a simplification that Wiktionary words as a variant or a cursive form', () => {
    expect(originOf('乐', src)).toMatchObject({ simplifiedFrom: '樂' });
    expect(originOf('专', src)).toMatchObject({ simplifiedFrom: '專' });
  });

  it('splits an untagged line that multiplies a part', () => {
    expect(originOf('磊', src).parts.map((p) => p.c)).toEqual(['石', '石', '石']);
  });

  it('reads the sound part that an ideographic Make Me a Hanzi entry names', () => {
    expect(originOf('炸', src).parts).toEqual([
      { c: '火', role: 'meaning' },
      { c: '乍', role: 'sound' },
    ]);
  });

  it('takes the own Make Me a Hanzi entry when a redirect leads to no origin', () => {
    expect(originOf('侠', src)).toMatchObject({ kind: 'compound', source: 'mmah' });
  });

  it('asks for no story when the source names only the parts', () => {
    expect(originOf('宮', src).storyMissing).toBeUndefined();
  });

  it('keeps the own origin of a section whose simplification no HSK word pairs', () => {
    expect(originOf('厂', src)).toMatchObject({ kind: 'picture' });
    expect(originOf('厂', src).simplifiedFrom).toBeUndefined();
  });

  it('keeps the Glyph origin section when the redirect target is built from the character', () => {
    expect(originOf('虫', src)).toMatchObject({ kind: 'picture' });
    expect(originOf('虫', src).simplifiedFrom).toBeUndefined();
  });

  it('keeps the Glyph origin section when no HSK word pairs the redirect as a traditional form', () => {
    expect(originOf('屮', src)).toMatchObject({ kind: 'picture' });
    expect(originOf('屮', src).simplifiedFrom).toBeUndefined();
  });

  it('takes the origin of the redirect when the simplification note names a form with no entry', () => {
    expect(originOf('龙', src)).toMatchObject({ kind: 'picture', simplifiedFrom: '龍' });
  });

  it('gives a compound with no named parts, not a dispute, when the text names no parts with "+"', () => {
    expect(originOf('比', src)).toMatchObject({ kind: 'compound', parts: [], unnamed: true });
  });

  it('reads "Origin uncertain" as an unclear origin (#700)', () => {
    const text = 'Origin uncertain. Oracle bone and bronze forms consist of 由 (or simply 口) over a sideways-standing basin.';
    const own = sourcesOf({ index: {}, glyphs: { 克: { liushu: [], loan: false, text } }, entries, strokeCounts: {} });
    expect(originOf('克', own)).toMatchObject({ kind: 'unclear', parts: [] });
  });

  it('gives an override two sound parts and no meaning part (#700)', () => {
    const origins = { 幹: { type: 'pictophonetic', phonetic: ['倝', '干'], reason: 'Wiktionary: both phonetic.' } };
    const own = sourcesOf({ index: {}, glyphs: {}, entries, strokeCounts: {}, origins });
    expect(originOf('幹', own).parts).toEqual([
      { c: '倝', role: 'sound' },
      { c: '干', role: 'sound' },
    ]);
  });

  it('gives an override two meaning parts, and a part drawn as another form', () => {
    const origins = {
      愛: { type: 'pictophonetic', semantic: ['心', { c: '夊', as: '夂' }], phonetic: '旡', reason: 'Wiktionary.' },
    };
    const own = sourcesOf({ index: {}, glyphs: {}, entries, strokeCounts: {}, origins });
    expect(originOf('愛', own).parts).toEqual([
      { c: '心', role: 'meaning' },
      { c: '夊', as: '夂', role: 'meaning' },
      { c: '旡', role: 'sound' },
    ]);
  });

  it('draws a part as itself when its other form is the simplified character (亩 of 畝)', () => {
    const origins = {
      畝: { type: 'pictophonetic', semantic: { c: '田', as: '亩' }, phonetic: '久', reason: 'Wiktionary.' },
    };
    const glyphs = { 亩: { liushu: [], loan: false, text: 'Simplified from 畝 (elimination of 久)' } };
    const own = sourcesOf({ index: {}, glyphs, entries, strokeCounts: {}, origins });
    expect(originOf('亩', own).parts[0]).toEqual({ c: '田', role: 'meaning' });
  });
});

describe('originOf of a simplified form with no Wiktionary text (#699)', () => {
  const glyphs = {
    變: { liushu: ['psc'], loan: false, text: 'Phono-semantic compound (形聲 /形声): semantic 攴 + phonetic 䜌.' },
    变: { liushu: [], loan: false, text: '', redirects: ['變'] },
    // kaikki.org gives 仅 more redirects than its traditional form.
    僅: { liushu: ['psc'], loan: false, text: 'Phono-semantic compound (形聲 /形声): semantic 人 + phonetic 堇.' },
    奴: { liushu: ['ic'], loan: false, text: 'Ideogrammic compound (會意 /会意): 女 + 又.' },
    仅: { liushu: [], loan: false, text: '', redirects: ['奴', '僅'] },
    盡: { liushu: ['ic'], loan: false, text: 'Ideogrammic compound (會意 /会意): 聿 + 灬 + 皿.' },
    儘: { liushu: ['psc'], loan: false, text: 'Phono-semantic compound (形聲 /形声): semantic 亻 + phonetic 盡.' },
    尽: { liushu: [], loan: false, text: '', redirects: ['盡', '儘'] },
    來: { liushu: ['p'], loan: false, text: 'Pictogram (象形) – a wheat plant.' },
    来: { liushu: [], loan: false, text: '', redirects: ['來'] },
    從: { liushu: ['psc'], loan: false, text: 'Phono-semantic compound (形聲 /形声): semantic 辵 + phonetic 从.' },
    从: { liushu: [], loan: false, text: '', redirects: ['從'] },
    // 閻 points to 豔 for one sense: no simplification.
    閻: { liushu: [], loan: false, text: '', redirects: ['豔'] },
    豔: { liushu: ['ic'], loan: false, text: 'Ideogrammic compound (會意 /会意): 豐 + 盍.' },
  };
  const stories = { 變: 'A hand with a stick changes the tangled threads.' };
  const cedictTrad = { 变: ['變'], 仅: ['僅'], 尽: ['儘', '盡'], 来: ['來'], 从: ['從'], 质: ['質'] };
  const withTrad = sourcesOf({ index: {}, glyphs, entries: new Map(), strokeCounts: {}, stories, cedictTrad });
  const without = sourcesOf({ index: {}, glyphs, entries: new Map(), strokeCounts: {}, stories });

  it('keeps the parts of the traditional origin, with the type simplified and the template story', () => {
    expect(originOf('变', withTrad)).toMatchObject({
      kind: 'compound',
      simplified: true,
      simplifiedFrom: '變',
      story: 'Simplified from 變.',
      parts: [
        { c: '攴', role: 'meaning' },
        { c: '䜌', role: 'sound' },
      ],
    });
  });

  it('takes the traditional form that CC-CEDICT gives over another redirect', () => {
    expect(originOf('仅', withTrad)).toMatchObject({ simplified: true, simplifiedFrom: '僅', story: 'Simplified from 僅.' });
  });

  it('takes the first redirect of Wiktionary that CC-CEDICT gives', () => {
    expect(originOf('尽', withTrad)).toMatchObject({ simplifiedFrom: '盡' });
  });

  it('takes the traditional form of CC-CEDICT when Wiktionary has no entry', () => {
    expect(originOf('质', withTrad)).toMatchObject({ simplified: true, simplifiedFrom: '質', story: 'Simplified from 質.' });
  });

  it('takes no traditional form that is built from the character', () => {
    expect(originOf('从', withTrad).simplified).toBeUndefined();
  });

  it('takes no redirect of an entry with no text that no source pairs', () => {
    expect(originOf('閻', withTrad).simplifiedFrom).toBeUndefined();
    expect(originOf('閻', without).simplifiedFrom).toBe('豔');
  });

  it('keeps the story of the traditional form with no CC-CEDICT pair', () => {
    expect(originOf('变', without)).toMatchObject({ simplifiedFrom: '變', story: stories.變 });
    expect(originOf('变', without).simplified).toBeUndefined();
    expect(originOf('来', without).simplified).toBeUndefined();
  });
});


describe('a sound part that lost strokes', () => {
  // 茶 draws 6 of the 7 strokes of 余.
  const part = (c, s, p) => ({ c, s, l: null, ...(p ? { p } : {}) });
  const yu = part('余', [3, 4, 5, 6, 7, 8], [part('𠆢', [3, 4]), part('朩', [5, 6, 7, 8])]);
  const line = (n) => Array.from({ length: n }, () => [0, 0, 10, 0]);
  const treeOf = (count) =>
    buildMeaningTrees({
      index: { '8336.json': { c: '茶', p: [part('艹', [0, 1, 2]), yu] } },
      glyphs: {
        茶: { liushu: ['psc'], loan: false, text: 'Phono-semantic compound (形聲 /形声): semantic 艹 + phonetic 余.' },
        余: { liushu: [], loan: false, text: 'Unclear.' },
      },
      entries: new Map([['余', { pinyin: ['yú'] }]]),
      strokeCounts: { 茶: 9 },
      medians: { 茶: line(9), 余: line(count) },
    }).files['8336.json'].p[1];

  it('is one sound part, marked as a changed form, with no shapes inside', () => {
    expect(treeOf(7)).toMatchObject({ c: '余', r: 'sound', y: 'yú', x: true, s: [3, 4, 5, 6, 7, 8] });
    expect(treeOf(7)).not.toHaveProperty('p');
  });

  it('has no mark when the part draws all its strokes', () => {
    expect(treeOf(6)).not.toHaveProperty('x');
  });
});
