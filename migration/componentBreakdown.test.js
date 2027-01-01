import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import {
  breakdownContext,
  breakdownFileName,
  breakdownOf,
  buildBreakdowns,
  compareWithWiktionary,
  firstSense,
  parseAcjk,
  parseIds,
  parseMakeMeAHanzi,
  strokeOrder,
  wiktionaryComposition,
  wordCharsOf,
  cedictTradOf,
} from './componentBreakdown';
import { endsOf } from './strokeMedians';
import { UNSOLVED_STORY } from './meaningTree';
import { STORY_WORDS, VERDICTS, storyWords } from './meaningReview';

const COMPONENTS = path.join(__dirname, 'components');
const SOURCE = path.join(COMPONENTS, 'source');
const readJson = (...parts) => JSON.parse(fs.readFileSync(path.join(...parts), 'utf8'));

/** The committed sources of the build. */
const entries = parseMakeMeAHanzi(fs.readFileSync(path.join(SOURCE, 'dictionary.txt'), 'utf8'));
const strokeCounts = readJson(SOURCE, 'stroke-counts.json').counts;
const strokeEnds = Object.fromEntries(
  Object.entries(readJson(SOURCE, 'stroke-medians.json').medians).map(([char, medians]) => [char, endsOf(medians)]),
);
const animcjk = readJson(SOURCE, 'animcjk.json');
const definitions = readJson(COMPONENTS, 'definitions.json').definitions;
const committedLabels = readJson(COMPONENTS, 'labels.json');

const sources = { entries, strokeCounts, strokeEnds, animcjk, definitions };

/** One context for the committed files: its build reads 18000 texts. */
const committed = breakdownContext({ ...sources, labels: committedLabels });

const breakdown = (char) => breakdownOf(committed, char);

/** The characters of a list of parts, null for a piece with no name. */
const charsOf = (parts) => parts.map((part) => part.c);

const range = (from, to) => [...Array(to - from + 1).keys()].map((i) => i + from);

/** Every part of a breakdown, at any depth. */
const allParts = (parts) => (parts ?? []).flatMap((part) => [part, ...allParts(part.p)]);

describe('parseAcjk', () => {
  it('gives each part the next strokes of the character', () => {
    const { char, strokes, root, irregular } = parseAcjk('續⿰糹.6賣15');
    expect({ char, strokes, irregular }).toEqual({ char: '續', strokes: 21, irregular: false });
    expect(root.kids).toEqual([
      { c: '糹', s: range(0, 5), kids: null },
      { c: '賣', s: range(6, 20), kids: null },
    ]);
  });

  it('gives a group with no name its text, and a named part its parts in place', () => {
    const [group, bird] = parseAcjk('難⿰⿱廿4⿻口3夫4隹.8').root.kids;
    expect(group).toMatchObject({ c: null, ids: '⿱廿⿻口夫', s: range(0, 10) });
    expect(bird).toMatchObject({ c: '隹', s: range(11, 18) });
    const [, buy] = parseAcjk('賣⿱士3買⿱罒5貝.7').root.kids;
    expect(buy).toMatchObject({ c: '買', s: range(3, 14) });
    expect(charsOf(buy.kids)).toEqual(['罒', '貝']);
  });

  it('joins the pieces of a split component', () => {
    const [nail, mouth] = parseAcjk('可⿹丁:1口.3丁:1').root.kids;
    expect(nail).toMatchObject({ c: '丁', s: [0, 4], kids: null });
    expect(nail.partial.map((piece) => piece.s)).toEqual([[0], [4]]);
    expect(mouth).toMatchObject({ c: '口', s: [1, 2, 3] });
  });

  it('joins a piece to its component when another part of the text holds it', () => {
    // 午 holds 干, and the last strokes of 干 come after the group that follows 午.
    const [noon, rest] = parseAcjk('年⿻午⿰丿1干.:1⿱一1丨1干.:2').root.kids;
    expect(noon).toMatchObject({ c: '午', s: [0, 1, 4, 5] });
    expect(rest.s).toEqual([2, 3]);
  });

  it('tells two split components of one character apart by their letter', () => {
    const { root } = parseAcjk('眔⿱⺫.5⿻丨1⿱八:a1八:b1八:a1八:b1');
    const [first, second] = root.kids[1].kids[1].kids;
    expect([first.s, second.s]).toEqual([[6, 8], [7, 9]]);
  });

  it('gives a stroke that two components share to both', () => {
    const [hill, hand] = parseAcjk('臼.⿱𠀉:3彐:2𠀉::彐:1').root.kids;
    expect(hill).toMatchObject({ c: '𠀉', s: [0, 1, 2, 5] });
    expect(hand).toMatchObject({ c: '彐', s: [3, 4, 5] });
  });

  it('gives a shared stroke inside a named part to that part, not to a second part of its name', () => {
    const [group] = parseAcjk('养⿱⿸⺶⿱丷.2⿻三3⺶::介:1介3').root.kids;
    const [sheep, between] = group.kids;
    const names = (node) => (node.kids ?? node.partial ?? []).flatMap((kid) => [kid.c, ...names(kid)]);
    expect(sheep).toMatchObject({ c: '⺶', s: [0, 1, 2, 3, 4, 5] });
    expect(names(sheep)).not.toContain('⺶');
    expect(between).toMatchObject({ c: '介', s: [5, 6, 7, 8] });
  });

  it('keeps both characters of one part', () => {
    const [, tongue] = parseAcjk('舎⿱𠆢2舌~𠮷.6').root.kids;
    expect(tongue).toMatchObject({ c: '𠮷', alt: '舌', s: range(2, 7) });
  });

  it('reads a text with another operand count, and marks it', () => {
    const party = parseAcjk('党⿳龸5兄⿱口3儿.2');
    expect(party.irregular).toBe(true);
    expect(party.root.kids.map((kid) => [kid.c, kid.s.length])).toEqual([['龸', 5], ['兄', 5]]);
    const clothes = parseAcjk('衣.亠2𧘇4');
    expect(clothes.irregular).toBe(true);
    expect(charsOf(clothes.root.kids)).toEqual(['亠', '𧘇']);
  });

  it('fails on a text with no stroke count', () => {
    expect(() => parseAcjk('𧘇.⿰⿱丿1𠄌1⿺1丿1㇏')).toThrow(/expected/);
  });

  it('parses every committed definition, with the operand counts of its operators', () => {
    for (const line of definitions) {
      const text = typeof line === 'object' ? line.text : line;
      expect(parseAcjk(text).irregular, text).toBe(false);
    }
  });
});

describe('strokeOrder', () => {
  const across = [0, 500, 900, 500];
  const down = [500, 900, 500, 0];
  const dot = [100, 800, 150, 750];

  it('gives each stroke its own index when the strokes are in the same order', () => {
    expect(strokeOrder([across, down], [[5, 495, 890, 505], down])).toEqual([0, 1]);
  });

  it('gives the place of each stroke when the order differs', () => {
    expect(strokeOrder([across, down, dot], [down, dot, across])).toEqual([2, 0, 1]);
  });

  it('gives null when the counts differ, or when two strokes are nearest to one stroke', () => {
    expect(strokeOrder([across, down], [across])).toBeNull();
    expect(strokeOrder([across, across], [across, down])).toBeNull();
  });
});

describe('breakdownOf', () => {
  it('splits every part of 續 until it is one stroke', () => {
    const { p } = breakdown('續');
    expect(p[0]).toMatchObject({ c: '糹', l: 'silk', s: range(0, 5) });
    expect(p[1]).toMatchObject({ c: '賣', y: 'mài', s: range(6, 20) });
    expect(charsOf(p[1].p)).toEqual(['士', '買']);
    expect(charsOf(p[1].p[1].p)).toEqual(['罒', '貝']);
    for (const part of allParts(p)) expect(Boolean(part.p)).toBe(part.s.length > 1);
  });

  it('names a part by the form that the character draws', () => {
    // Make Me a Hanzi calls the right side of 聯 絲, whose parts sit side by side.
    const [ear, silk] = breakdown('聯').p;
    expect(ear).toMatchObject({ c: '耳', s: range(0, 5) });
    expect(silk).toMatchObject({ c: '𢇇', s: range(6, 16) });
    expect(silk.p.map((part) => [part.c, part.s])).toEqual([
      ['𢆶', range(6, 11)],
      ['丱', range(12, 16)],
    ]);
    expect(breakdown('跑').p[0]).toMatchObject({ c: '𧾷', l: 'foot' });
  });

  it('gives a part the definition of its character with the same number of strokes', () => {
    // 朗 draws 良 with 6 strokes, and 良 alone has 7. The definitions file has the form.
    const [good] = breakdown('朗').p;
    expect(good).toMatchObject({ c: '良', s: range(0, 5) });
    expect(charsOf(good.p)).toEqual(['丶', '𫜹', '𠄌', '丶']);
  });

  it('makes a group that the labels file names a step, and joins the pieces of any other group', () => {
    const [clay, bird] = breakdown('難').p;
    expect(clay).toMatchObject({ c: '𦰩', l: 'clay (old form)', s: range(0, 10) });
    expect(charsOf(clay.p)).toEqual(['廿', '口', '夫']);
    expect(bird).toMatchObject({ c: '隹' });
    const plain = breakdownOf(breakdownContext({ ...sources, labels: {} }), '難');
    expect(charsOf(plain.p)).toEqual(['廿', '口', '夫', '隹']);
  });

  it('keeps a group that is a real character as a step', () => {
    const brain = breakdown('脑').p[1];
    expect(brain).toMatchObject({ c: '㐫', l: 'fierce (old form)', s: range(4, 9) });
    expect(charsOf(brain.p)).toEqual(['亠', '凶']);
  });

  it('takes the Make Me a Hanzi entry of a character that AnimCJK draws with other strokes', () => {
    const { p } = breakdown('僱');
    expect(p.map((part) => [part.c, part.s])).toEqual([['亻', [0, 1]], ['雇', range(2, 13)]]);
    expect(charsOf(p[1].p)).toEqual(['户', '隹']);
  });

  it('takes a definition of the file before the other sources', () => {
    // Make Me a Hanzi calls the right side of 嘆 堇, whose bottom is 土.
    const sigh = breakdown('嘆').p[1];
    expect(sigh).toMatchObject({ c: '𦰩', s: range(3, 13) });
    expect(charsOf(sigh.p)).toEqual(['廿', '口', '夫']);
  });

  it('splits 酉 into 兀 laid over 日, with the bottom line in 日', () => {
    // AnimCJK gives 酉 as 西 + 一, so its 口 closed on the inner line.
    expect(breakdown('酉').p.map((part) => [part.c, part.s])).toEqual([
      ['兀', [0, 3, 4]],
      ['日', [1, 2, 5, 6]],
    ]);
    const wine = breakdown('酒').p.find((part) => part.c === '酉');
    expect(charsOf(wine.p)).toEqual(['兀', '日']);
  });

  it('gives a stroke that two parts share to both', () => {
    const [field, earth] = breakdown('里').p;
    expect(field).toMatchObject({ c: '田', s: [0, 1, 2, 3, 4] });
    expect(earth).toMatchObject({ c: '土', s: [4, 5, 6] });
  });

  it('pairs two strokes again when each one is proved to be in the place of the other', () => {
    // 里 draws 田 as 丨 𠃍 一 一 丨, and 田 alone is 丨 𠃍 一 丨 一.
    const [field] = breakdown('里').p;
    expect(field.p.map((part) => [part.c, part.s])).toEqual([['囗', [0, 1, 3]], ['十', [2, 4]]]);
    expect(field.p[1].p.map((part) => [part.c, part.s])).toEqual([['一', [2]], ['丨', [4]]]);
    // 布 draws 𠂇 as 一 丿, and the definition of 𠂇 is 丿 一.
    const hand = breakdown('佈').p[1].p[0];
    expect(hand.p.map((part) => [part.c, part.s])).toEqual([['一', [2]], ['丿', [3]]]);
  });

  it('leaves a stroke with a loose name in its place', () => {
    // AnimCJK calls the dot of 監 一. No other stroke is in the wrong place.
    const { p } = breakdown('監');
    expect(p.map((part) => [part.c, part.s])).toEqual([
      ['臣', range(0, 5)],
      ['𠂉', [6, 7]],
      ['一', [8]],
      ['皿', range(9, 13)],
    ]);
  });

  it('pairs no strokes again with no stroke ends', () => {
    const context = breakdownContext({ ...sources, strokeEnds: undefined, labels: {} });
    const field = breakdownOf(context, '里').p[0];
    expect(field.p.map((part) => [part.c, part.s])).toEqual([['囗', [0, 1, 4]], ['十', [2, 3]]]);
  });

  it('gives a character of one stroke no parts', () => {
    expect(breakdown('一')).toMatchObject({ c: '一', p: null });
  });

  it('fails when the stroke data has no character', () => {
    const context = breakdownContext({ ...sources, strokeCounts: {}, labels: {} });
    expect(() => breakdownOf(context, '射')).toThrow(/no Hanzi Writer stroke data/);
  });
});

describe('the meaning tree of buildBreakdowns', () => {
  /** Glyph origins in the shape of wiktionary-glyphs.json, as Wiktionary words them. */
  const glyph = (liushu, text, loan = false) => ({ liushu, loan, text });
  const glyphs = {
    木: glyph(['p'], 'Pictogram (象形) – a tree: branches on top, roots on the bottom.'),
    他: glyph(['psc'], 'Phono-semantic compound (形聲 /形声): semantic 亻 (“man”) + phonetic 也.'),
    照: glyph(['psc'], 'Phono-semantic compound (形聲 /形声): semantic 灬 (“fire”) + phonetic 昭.'),
    昭: glyph(['psc'], 'Phono-semantic compound (形聲 /形声): semantic 日 (“sun”) + phonetic 召.'),
    召: glyph(['psc'], 'Phono-semantic compound (形聲 /形声): semantic 口 (“mouth”) + phonetic 刀.'),
    鸡: glyph([], 'Simplified from 鷄 (奚 → 又 and 鳥 → 鸟)'),
    鷄: glyph(['psc'], 'Phono-semantic compound (形聲 /形声): semantic 鳥 (“bird”) + phonetic 奚.'),
    東: glyph(['p', 'ic'], 'Two theories: a bag tied at both ends, or the sun behind a tree.'),
    來: glyph(['p'], 'Pictogram (象形) of wheat.', true),
    丈: glyph(['ic'], 'Ideogrammic compound (會意 /会意): 十 (“ten”) + 又 (“hand”) – ten chi is one zhang.'),
    休: glyph(['ic'], 'Ideogrammic compound (會意 /会意): 人 (“person”) + 龘 (“dragons”) + 齉 (“snuffle”).'),
    汉: glyph([], 'Simplified from 漢 (elimination of right component to 又 (yòu)).'),
    明: glyph(['ic'], 'Ideogrammic compound (會意 /会意): 日 (“sun”) + 月 (“moon”).'),
    肝: glyph(['psc'], 'Phono-semantic compound (形聲 /形声): semantic ⺼ (“flesh”) + phonetic 干.'),
    池: glyph(['psc'], 'Phono-semantic compound (形聲 /形声): semantic 氵 + phonetic 也.'),
    好: glyph(['ic'], 'Ideogrammic compound (會意 /会意): 女 (“woman”) + 子 (“child”).'),
  };
  const build = (chars, options = {}) =>
    buildBreakdowns({ chars, ...sources, labels: {}, glyphs, loans: { loans: { 來: 'A stalk of wheat; borrowed for its sound to mean “come”' } }, ...options });
  const file = (result, char) => result.files[breakdownFileName(char)];
  /** A tree as `char(role)[parts]`, for a short expect. */
  const shape = (parts) => (parts ?? []).map((p) => `${p.c ?? '·'}(${p.r ?? ''})${p.p ? `[${shape(p.p)}]` : ''}`).join(' ');

  it('keeps a pictograph whole, with the story of Make Me a Hanzi when its type agrees', () => {
    expect(file(build(['木']), '木')).toEqual({ c: '木', p: null, k: 'pictographic', t: 'A tree' });
  });

  it('splits a meaning-and-sound character by Wiktionary over a story of Make Me a Hanzi', () => {
    // Make Me a Hanzi tells 他 as a story: 'An additional, "also" 也 person 亻'.
    const tree = file(build(['他']), '他');
    expect(shape(tree.p)).toBe('亻(meaning) 也(sound)');
    expect(tree.k).toBe('pictophonetic');
    expect(tree).not.toHaveProperty('t');
    expect(tree.p[1]).toMatchObject({ c: '也', s: [2, 3, 4], y: 'yě' });
  });

  it('splits a part through its own origin, at every level', () => {
    const tree = file(build(['照']), '照');
    expect(shape(tree.p)).toBe('昭(sound)[日(meaning) 召(sound)[刀(sound) 口(meaning)]] 灬(meaning)');
  });

  it('gives a simplified form the origin of its traditional form, and a replaced part no role', () => {
    const tree = file(build(['鸡']), '鸡');
    expect(shape(tree.p)).toBe('又(empty) 鸟(meaning)');
    // The traditional origin has a sound part, though the simplification took it away.
    expect(tree.k).toBe('pictophonetic');
  });

  describe('a simplified form with no Wiktionary text (#699)', () => {
    // Recorded entries of wiktionary-glyphs.json.
    const simplified = {
      ...glyphs,
      拨: glyph([], ''),
      撥: glyph(['psc'], 'Phono-semantic compound (形聲 /形声, OC *paːd): semantic 手 (“hand”) + phonetic 發 (OC *pad).'),
      发: { ...glyph([], 'Simplified from 發 in the 1956 Chinese Character Simplification Scheme by the People\'s Republic of China.'), redirects: ['發', '髮'], section: true },
      發: glyph(['p'], 'Pictogram (象形) (OC *pad) — a bow firing an arrow.'),
      决: glyph([], ''),
      決: glyph(['psc'], 'Phono-semantic compound (形聲 /形声, OC *kʷeːd, *qʰʷeːd): semantic 氵 + phonetic 夬 (OC *kʷraːds).'),
    };
    const cedictTrad = { 拨: ['撥'], 发: ['發', '髮'], 决: ['決'] };
    const built = (char, options = {}) => file(build([char], { glyphs: simplified, cedictTrad, ...options }), char);

    it('keeps the split of the traditional origin, with the type simplified', () => {
      const tree = built('拨');
      expect(shape(tree.p)).toBe('扌(meaning) 发(sound)');
      expect(tree.k).toBe('simplified');
    });

    it('names a replaced part that a source pairs, and no other', () => {
      expect(built('拨').t).toBe('Simplified from 撥: 发 replaces 發.');
      // No source pairs 冫 with 氵.
      expect(built('决').t).toBe('Simplified from 決.');
    });

    it('gives a new sound part its own name and label, not those of the part it replaced (#701)', () => {
      // 烟 writes 因 (yīn) where 煙 has the sound part 垔 (yīn): 因 is a new
      // sound part, not 垔 written in another shape.
      const tree = file(
        build(['烟'], {
          glyphs: {
            ...simplified,
            烟: { ...glyph([], ''), redirects: ['煙'] },
            煙: glyph(['psc'], 'Phono-semantic compound (形聲 /形声, OC *qiːn): semantic 火 (“fire”) + phonetic 垔 (OC *qin).'),
          },
          cedictTrad: { 烟: ['煙'] },
        }),
        '烟',
      );
      const sound = tree.p.find((p) => p.r === 'sound');
      expect(sound).toMatchObject({ c: '因', l: 'cause', y: 'yīn' });
      expect(sound).not.toHaveProperty('w');
    });

    it('takes the line of the stories file first', () => {
      expect(built('决', { stories: { 决: 'Water 氵 breaks through a dyke.' } }).t).toBe('Water 氵 breaks through a dyke.');
    });
  });

  it('gives a part with the role shape or empty no label and no pinyin (#700)', () => {
    // REVIEW.md rule 16: whatever character names its strokes.
    for (const part of file(build(['休']), '休').p) {
      expect(part).toMatchObject({ r: 'shape', l: null });
      expect(part).not.toHaveProperty('y');
    }
    const [hand] = file(build(['鸡']), '鸡').p;
    expect(hand).toMatchObject({ c: '又', r: 'empty', l: null });
    expect(hand).not.toHaveProperty('y');
  });

  describe('the build corrections of #700', () => {
    // Recorded entries of wiktionary-glyphs.json.
    const recorded = {
      ...glyphs,
      紧: glyph([], 'Simplified from 緊 (臤 → 𰀡).'),
      緊: glyph(['psc'], 'Phono-semantic compound (形聲 /形声, OC *kinʔ): phonetic 臤 (OC *kʰaːn) + semantic 糸.'),
      径: glyph([], 'Simplified from 徑 (巠 → 𢀖) based on the table of 54 simplified radical components.'),
      徑: glyph(['psc'], 'Phono-semantic compound (形聲 /形声, OC *keːŋs): semantic 彳 + phonetic 巠 (OC *keːŋ).'),
      罚: glyph([], 'Simplified from 罰 (言 → 讠).'),
      罰: glyph(['ic'], 'Ideogrammic compound (會意 /会意): semantic 詈 (“abuse verbally”) + semantic 刀 (“knife”). To abuse verbally and to use a knife improperly represent a crime.'),
      腾: glyph([], 'Simplified from 騰 (馬 → 马).'),
      騰: glyph(['psc'], 'Phono-semantic compound (形聲 /形声, OC *l\'ɯːŋ): phonetic 朕 (OC *l\'ɯmʔ) + semantic 馬 (“horse”) – a horse\'s gallop, prance.'),
      阻: glyph(['psc'], 'Phono-semantic compound (形聲 /形声, OC *ʔsraʔ): semantic 阝 + phonetic 且 (OC *sʰjaːʔ).'),
      郊: glyph(['psc'], 'Phono-semantic compound (形聲 /形声, OC *kreːw): phonetic 交 (OC *kreːw) + semantic 阝.'),
      李: glyph(
        ['psc'],
        'Oracle bone script: Phono-semantic compound (形聲 /形声, OC *rɯʔ): phonetic 來 (OC *m·rɯːɡ, “wheat”) + semantic 子. The phonetic part 來 became gradually corrupted to yield 木 (“tree”).\n' +
          'Shuowen erroneously remarks that this is a phono-semantic compound (形聲 /形声, OC *rɯʔ): semantic 木 (“tree”) + phonetic 子 (OC *ʔslɯʔ).',
      ),
      維: glyph(['psc'], 'Phono-semantic compound (形聲 /形声, OC *ɢʷi): semantic 糸 (“thread”) + abbreviated phonetic 唯 (OC *ɢʷi, *ɢʷiʔ).'),
      唯: glyph(['psc'], 'Phono-semantic compound (形聲 /形声, OC *ɢʷi, *ɢʷiʔ): semantic 口 (“mouth”) + phonetic 隹 (OC *ɢʷiʔ, *ɢʷiʔ).'),
      伤: glyph([], 'Simplified from 傷 (昜 → 力).'),
      傷: glyph(['psc'], 'Phono-semantic compound (形聲 /形声, OC *qʰjaŋ): semantic 亻 + abbreviated phonetic 𥏻 (OC *qʰjaŋ).'),
    };
    const built = (char, options = {}) => file(build([char], { glyphs: recorded, ...options }), char);

    it('names a piece by the form that the simplification note gives, with the stroke count of its composition', () => {
      // AnimCJK names the strokes 収, a look-alike; Wiktionary gives 𰀡 as ⿲丨丨又.
      expect(shape(built('紧', { compositions: { '𰀡': '⿲丨丨又' } }).p)).toBe('𰀡(empty) 糸(meaning)');
      expect(shape(built('紧').p)).toBe('収(empty) 糸(meaning)');
    });

    it('takes the form of the note over a look-alike name', () => {
      // AnimCJK names the strokes 圣. The role of 𢀖 depends on its reading,
      // which only the full stroke index gives (sound, as 巠, in the build).
      expect(shape(built('径').p)).toBe('彳(meaning) 圣(empty)');
      expect(shape(built('径', { formCounts: { '𢀖': 5 } }).p)).toMatch(/^彳\(meaning\) 𢀖\(/);
    });

    it('splits the strokes left in a simplified form into the groups the stroke index names', () => {
      expect(shape(built('罚').p)).toBe('罒(empty) 讠(empty) 刂(meaning)');
    });

    it('names a group with no name by the missing part with its stroke count', () => {
      expect(shape(built('腾').p)).toBe('朕(sound) 马(meaning)');
    });

    it('names no second piece by a form that another piece already shows', () => {
      // The note gives 力; the stroke index already names the lower piece 力.
      expect(shape(built('伤').p)).not.toMatch(/力.*力/);
    });

    it('gives the side form 阝 the label of its side', () => {
      const byForm = { 阝: { 阜: { label: 'mound' }, 邑: { label: 'town' } } };
      const labels = { labels: {}, byForm };
      expect(built('阻', { labels }).p[0]).toMatchObject({ c: '阝', l: 'mound', w: '阜' });
      expect(built('郊', { labels }).p[1]).toMatchObject({ c: '阝', l: 'town', w: '邑' });
    });

    it('takes no reading that Wiktionary calls an error', () => {
      const tree = built('李');
      expect(shape(tree.p)).toBe('木(sound) 子(meaning)');
      expect(tree.p[0]).toMatchObject({ w: '來' });
    });

    it('gives a part drawn as another form the type of that form', () => {
      // 隹 is a picture; the part stands for 唯, a meaning-and-sound compound.
      expect(built('維').p[1]).toMatchObject({ c: '隹', w: '唯', k: 'pictophonetic' });
    });
  });

  it('does not split a character whose origin Wiktionary gives in two types', () => {
    const result = build(['東']);
    expect(file(result, '東')).toMatchObject({ p: null, k: 'contested' });
    expect(result.gaps.filter((g) => g.type === 'no story')).toEqual([]);
  });

  it('keeps a loan whole, with its line of the loans file', () => {
    expect(file(build(['來']), '來')).toMatchObject({
      p: null,
      t: 'A stalk of wheat; borrowed for its sound to mean “come”',
    });
  });

  it('takes the story from the stories file when the sources disagree, and lists a gap with none', () => {
    const none = build(['丈']);
    expect(file(none, '丈')).not.toHaveProperty('t');
    expect(none.gaps).toContainEqual({ type: 'no story', char: '丈', part: '丈', detail: '', chars: ['丈'] });
    const told = build(['丈'], { stories: { 丈: 'A hand measuring ten lengths' } });
    expect(file(told, '丈').t).toBe('A hand measuring ten lengths');
    expect(told.gaps.filter((g) => g.type === 'no story')).toEqual([]);
    expect(told.unusedStories).toEqual([]);
  });

  it('lists a line of the stories file that no tree uses', () => {
    expect(build(['丈'], { stories: { 丈: 'A hand', 龘: 'Dragons' } }).unusedStories).toEqual(['龘']);
  });

  it('gives no role but shape to the parts of a character whose origin names a part with no strokes', () => {
    const result = build(['休']);
    expect(file(result, '休').p.map((p) => p.r)).toEqual(['shape', 'shape']);
    expect(result.gaps).toContainEqual(
      expect.objectContaining({ type: 'no strokes', char: '休', part: '龘 齉', chars: ['休'] }),
    );
  });

  it('keeps the role of a part that is drawn when one other part has no strokes', () => {
    const one = { 監: glyph(['psc'], 'Phono-semantic compound (形聲 /形声): semantic 皿 (“dish”) + phonetic 龘.') };
    const roles = (g) => file(build(['監'], { glyphs: g }), '監').p.map((p) => `${p.c} ${p.r}`);
    expect(roles(one)).toEqual(['臣 shape', '丿 shape', '一 shape', '一 shape', '皿 meaning']);
    // Two missing parts prove nothing about the part that is drawn.
    const two = { 監: glyph(['ic'], 'Ideogrammic compound (會意 /会意): 皿 (“dish”) + 龘 (“dragons”) + 齉 (“snuffle”).') };
    expect(roles(two)).toEqual(['臣 shape', '丿 shape', '一 shape', '一 shape', '皿 shape']);
  });

  it('drops the gap of a part with no strokes when the atom has a story line', () => {
    const result = build(['休'], { stories: { 休: 'A person resting' } });
    expect(result.gaps.filter((g) => g.type === 'no strokes' && g.char === '休')).toEqual([]);
  });

  it('lists a sound part that shares neither its initial nor its final with the character', () => {
    // 他 tā and 也 yě
    expect(build(['他']).gaps).toContainEqual({
      type: 'sound far',
      char: '他',
      part: '也',
      detail: 'tā vs yě',
      chars: ['他'],
    });
  });

  it('lists a simplification note that does not parse', () => {
    expect(build(['汉']).gaps).toContainEqual(
      expect.objectContaining({ type: 'simplification', char: '汉', chars: ['汉'] }),
    );
  });

  it('lists each gap once, with the characters that it touches, the most first', () => {
    const { gaps } = build(['他', '照', '昭']);
    // 灬 and 日 have no Wiktionary entry in the fixture: no gap. 召 shào and 刀 dāo share their final.
    expect(gaps[0].chars.length).toBeGreaterThanOrEqual(gaps[gaps.length - 1].chars.length);
    expect(new Set(gaps.map((g) => [g.type, g.char, g.part].join())).size).toBe(gaps.length);
  });

  it('gives a part the label of its origin in this tree', () => {
    const labels = { labels: { 月: 'moon or flesh' }, inOrigin: { 月: { 明: 'moon', 肝: { label: 'flesh', reason: 'semantic ⺼' } } } };
    const result = build(['明', '肝'], { labels });
    expect(file(result, '明').p.find((p) => p.c === '月').l).toBe('moon');
    expect(file(result, '肝').p.find((p) => p.c === '月').l).toBe('flesh');
    expect(result.unused).toEqual([]);
  });

  describe('a form with two origins', () => {
    // 月 is the moon in 明 and the flesh ⺼ in 肝: the origin of the parent names the form.
    const labels = {
      labels: { 月: 'moon or flesh', 干: 'shield', 日: 'sun' },
      byForm: { 月: { 月: 'moon', '⺼': { label: 'flesh', reason: 'Wiktionary names ⺼' } } },
    };
    const stories = { '⺼': 'From 肉: meat, written as 月 at the side' };

    it('takes the label and the story of the form that the origin names', () => {
      const part = file(build(['肝'], { labels, stories }), '肝').p.find((p) => p.c === '月');
      expect(part).toMatchObject({ l: 'flesh', w: '⺼', t: 'From 肉: meat, written as 月 at the side' });
    });

    it('takes the label of the form itself when the origin names it', () => {
      const part = file(build(['明'], { labels, stories }), '明').p.find((p) => p.c === '月');
      expect(part.l).toBe('moon');
      expect(part).not.toHaveProperty('w');
    });

    it('gives a side form of the drawn form no story but its own line', () => {
      const part = file(build(['肝'], { labels, stories: {} }), '肝').p.find((p) => p.c === '月');
      expect(part).not.toHaveProperty('t');
    });

    it('shows no pinyin on a form that is no word', () => {
      const part = file(build(['肝'], { labels, stories, words: new Set(['月', '干']) }), '肝').p.find((p) => p.c === '月');
      expect(part).not.toHaveProperty('y');
    });

    it('lists a form of byForm that no tree names', () => {
      const result = build(['明'], { labels: { ...labels, byForm: { 月: { 月: 'moon', 肉: 'flesh' } } }, stories: {} });
      expect(result.unused).toContain('月 as 肉');
      expect(result.unused).not.toContain('月 as 月');
    });

    it('gives the review node of the named form', () => {
      const result = build(['肝'], { labels, stories });
      expect(result.nodes.map((n) => n.c)).toContain('⺼');
    });

  });

  describe('an origins.json line over a Wiktionary type tag', () => {
    const origins = (reason) => ({ 木: { type: 'pictographic', hint: 'A tree with its roots', ...(reason ? { reason } : {}) } });

    it('applies when the line has a reason of the review pass', () => {
      expect(file(build(['木'], { origins: origins('Wiktionary: …') }), '木').t).toBe('A tree with its roots');
    });

    it('gives way to the tag when the line has no reason', () => {
      expect(file(build(['木'], { origins: origins() }), '木').t).toBe('A tree');
    });

    it('marks an origin contested', () => {
      const tree = file(build(['木'], { origins: { 木: { type: 'contested', reason: '…' } } }), '木');
      expect(tree.k).toBe('contested');
      expect(tree.p).toBeNull();
    });

    it('splits a contested origin whose line names its parts, and a disputed part shows no label', () => {
      const line = { type: 'contested', semantic: '女', disputed: '子', reason: '…' };
      const tree = file(build(['好'], { origins: { 好: line }, labels: { labels: { 女: 'woman', 子: 'child' } } }), '好');
      expect(tree.k).toBe('contested');
      expect(shape(tree.p)).toBe('女(meaning) 子(disputed)');
      expect(tree.p[0].l).toBe('woman');
      expect(tree.p[1].l).toBeNull();
      expect(tree.p[1]).not.toHaveProperty('y');
      // The gloss hint still names the part.
      expect(tree.p[1].h).toBe('child');
      expect(tree.p[0]).not.toHaveProperty('h');
    });

    it('names a part twice with parts', () => {
      const origins = { 林: { type: 'ideographic', parts: ['木', '木'], hint: 'Two trees', reason: '…' } };
      expect(file(build(['林'], { origins }), '林').p.map((p) => p.c)).toEqual(['木', '木']);
    });
  });

  describe('a part drawn as another form', () => {
    // The origin of 可 names 丂, and the strokes draw 丁.
    const glyphs = {
      可: glyph(['psc'], 'Phono-semantic compound (形聲 /形声): semantic 口 (“mouth”) + phonetic 丂.'),
      丂: glyph(['p'], 'Pictogram (象形) – breath held back.'),
      丁: glyph(['p'], 'Pictogram (象形) – a nail.'),
    };
    const labels = { labels: { 丂: 'breath', 丁: 'nail', 口: 'mouth' } };
    const stories = { 丂: 'Breath held back by an obstacle.', 丁: 'A nail, seen from the side.' };
    const part = (result) => file(result, '可').p.find((p) => p.w === '丂');

    it('takes the label, the story and the type of the named form', () => {
      expect(part(build(['可'], { glyphs, labels, stories }))).toMatchObject({
        c: '丁',
        w: '丂',
        l: 'breath',
        t: 'Breath held back by an obstacle.',
        k: 'pictographic',
      });
    });

    it('gives a sound part the sound of the named form', () => {
      expect(part(build(['可'], { glyphs, labels, stories })).y).toBe('kǎo');
    });

    it('is a level of the review node of the named form', () => {
      const nodes = build(['可'], { glyphs, labels, stories }).nodes.map((n) => n.c);
      expect(nodes).toContain('丂');
      expect(nodes).not.toContain('丁');
    });
  });

  it('shows pinyin only on a sound part and on a character that is a word', () => {
    const result = build(['池', '好'], { words: new Set(['女', '也']) });
    const [water, sound] = file(result, '池').p;
    expect(water).not.toHaveProperty('y');
    expect(sound).toMatchObject({ c: '也', y: 'yě' });
    const [woman, child] = file(result, '好').p;
    expect(woman).toMatchObject({ c: '女', y: 'nǚ' });
    // 子 is no word of the fixture, and its role is meaning.
    expect(child).not.toHaveProperty('y');
  });

  it('gives a side form no pinyin, though its full form is a word', () => {
    const result = build(['池'], { words: new Set(['水', '也']) });
    expect(file(result, '池').p[0]).not.toHaveProperty('y');
  });

  it('gives a meaning-and-sound compound its line of the stories file', () => {
    const tree = file(build(['他'], { stories: { 他: { story: 'A person 亻; 也 gave the old sound', reason: 'pilot' } } }), '他');
    expect(tree).toMatchObject({ k: 'pictophonetic', t: 'A person 亻; 也 gave the old sound' });
  });

  it('takes the story of Make Me a Hanzi until the final gate, then only the stories file', () => {
    expect(file(build(['木']), '木').t).toBe('A tree');
    const gated = build(['木'], { finalGate: true });
    expect(file(gated, '木')).not.toHaveProperty('t');
    expect(gated.storyless).toEqual(['木']);
    const told = build(['木'], { finalGate: true, stories: { 木: 'A tree: trunk, branches and roots' } });
    expect(file(told, '木').t).toBe('A tree: trunk, branches and roots');
    expect(told.storyless).toEqual([]);
  });

  it('asks no story line after the final gate of a shape with no origin type', () => {
    // 䒑 is a shape of 前 with no origin type: the story of 前 says what it was.
    const gated = build(['前'], { finalGate: true });
    const shape = gated.nodes.find((n) => n.c === '䒑');
    expect(shape.levels.every((level) => level.k === null)).toBe(true);
    expect(gated.storyless).not.toContain('䒑');
    expect(gated.storyless).toContain('前');
  });

  it('lists no node with no story line before the final gate', () => {
    expect(build(['木']).storyless).toEqual([]);
  });

  it('counts the reviewed, stale, flagged and unreviewed nodes of the record', () => {
    const first = build(['他']);
    const hash = first.nodes.find((n) => n.c === '也').hash;
    const record = {
      也: { hash, verdict: 'ok', date: '2026-12-04' },
      亻: { hash: 'old', verdict: 'ok', date: '2026-12-01' },
    };
    expect(build(['他'], { record }).reviews).toEqual({ reviewed: 1, stale: 1, flagged: 0, unreviewed: 1 });
  });

  it('keeps in the stroke index the full tree, and in the files no stroke split of an atom', () => {
    const result = build(['木']);
    expect(result.index[breakdownFileName('木')].p).not.toBeNull();
  });
});

describe('buildBreakdowns', () => {
  const build = (chars, options = {}) => buildBreakdowns({ chars, ...sources, labels: {}, ...options });

  it('splits a named part with no definition into its strokes, and lists it', () => {
    const result = build(['朗'], { definitions: [] });
    expect(result.unresolved).toEqual(['朗 > 良/6']);
    const good = result.index[breakdownFileName('朗')].p[0];
    expect(good.p).toEqual(range(0, 5).map((i) => ({ c: null, s: [i], l: null })));
    expect(build(['朗']).unresolved).toEqual([]);
  });

  it('names no group by a decomposition that leaves out strokes of its character', () => {
    // Make Me a Hanzi gives 求 as ⿻一氺, and the dot is in no piece.
    const result = build(['求', '囱']);
    const named = (parts) => (parts ?? []).flatMap((part) => [part.c, ...named(part.p)]);
    expect(named(result.index[breakdownFileName('求')].p)).not.toContain('求');
    expect(named(result.index[breakdownFileName('囱')].p)).not.toContain('囱');
  });

  it('lists a part that has the name of a character above it', () => {
    // 好 = 女 + 子, and the labels file names the group of 子 好.
    const result = build(['好'], { definitions: ['好⿰女3⿱乛1⿻一1亅1'], labels: { groups: { '⿱乛⿻一亅': '好' } } });
    expect(result.selfNamed).toEqual(['好 > 好']);
    expect(build(['好']).selfNamed).toEqual([]);
  });

  it('names no group of a definition line with "groups": false', () => {
    const text = '好⿰女3⿱乛1⿻一1亅1';
    const labels = { groups: { '⿱乛⿻一亅': '子' } };
    const parts = (definitions) => build(['好'], { definitions, labels }).index[breakdownFileName('好')].p.map((p) => p.c);
    expect(parts([text])).toEqual(['女', '子']);
    expect(parts([{ text, groups: false }])).toEqual(['女', '乛', '亅', '一']);
  });

  it('lists the definitions of the file that no breakdown uses', () => {
    const text = '良⿱丶1⿰⿰𫜹3𠄌1丶1';
    expect(build(['朗'], { definitions: [text] }).unusedDefinitions).toEqual([]);
    expect(build(['射'], { definitions: [text] }).unusedDefinitions).toEqual([text]);
  });

  it('gives the source of the definition of each character', () => {
    const result = build(['續', '僱', '嘆', '一']);
    expect(result.sources).toEqual({ 續: 'hans', 僱: 'makemeahanzi', 嘆: 'file', 一: null });
  });

  it('lists the parts that the top character draws in another stroke order', () => {
    expect(build(['里']).reordered).toEqual(['里 > 十/2', '里 > 田/5']);
  });

  it('lists the texts in use that have another operand count', () => {
    expect(build(['党']).irregular).toEqual(['hans: 党⿳龸5兄⿱口3儿.2']);
  });

  it('names each file by the code point of its character, and skips a character with no data', () => {
    const result = build(['礙', '\u{2FFFF}']);
    expect(Object.keys(result.files)).toContain('7919');
    expect(result.missing).toEqual(['\u{2FFFF}']);
  });

  it('gives a part that is only a shape its label and no pinyin', () => {
    const shape = (labels) =>
      allParts(build(['嚴'], { labels }).index[breakdownFileName('嚴')].p).find((part) => part.c === '丅');
    expect(shape({ labels: { 丅: 'below' } })).toMatchObject({ l: 'below', y: 'xià' });
    const part = shape({ labels: { 丅: 'T shape' }, shapes: ['丅'] });
    expect(part.l).toBe('T shape');
    expect(part).not.toHaveProperty('y');
  });

  it('fills a part with a fallback label, and lists it', () => {
    const result = build(['射']);
    const [body, hand] = result.index[breakdownFileName('射')].p;
    expect([body.l, hand.l]).toEqual(['body', 'inch']);
    expect(result.fallback).toContain('身');
    const labelled = build(['射'], { labels: { labels: { 身: 'body', 寸: 'hand' } } });
    expect(labelled.index[breakdownFileName('射')].p[1].l).toBe('hand');
    expect(labelled.fallback).not.toContain('身');
  });

  it('lists an override for a character with no breakdown file', () => {
    expect(build(['妈'], { origins: { 妈: null, 㚢: null } }).unknownOrigins).toEqual(['㚢']);
  });

  it('lists the labels of parts that are in no meaning tree', () => {
    // 好 splits into 女 and 子; the stroke index splits 子 further, and no meaning tree shows its strokes.
    const glyphs = { 好: { liushu: ['ic'], loan: false, text: 'Ideogrammic compound (會意): 女 (“woman”) + 子 (“child”).' } };
    const result = build(['好'], { glyphs, labels: { labels: { 女: 'woman', 亅: 'hook', 龘: 'dragons' } } });
    expect(result.unused).toEqual(['亅', '龘']);
  });
});

describe('the committed files', () => {
  // JSON.parse keeps only the last of two equal keys, so a second section
  // (a second "inOrigin") would hide the first without an error.
  it.each(['labels.json', 'stories.json', 'origins.json'])('has each key once in each object of %s', (name) => {
    const text = fs.readFileSync(path.join(COMPONENTS, name), 'utf8');
    const open = [];
    const dupes = [];
    for (const m of text.matchAll(/"((?:[^"\\]|\\.)*)"(\s*:)?|[{}]/g)) {
      if (m[0] === '{') open.push(new Set());
      else if (m[0] === '}') open.pop();
      else if (m[2]) {
        const keys = open[open.length - 1];
        if (keys.has(m[1])) dupes.push(m[1]);
        keys.add(m[1]);
      }
    }
    expect(dupes).toEqual([]);
  });

  /** Each character that AnimCJK and Hanzi Writer both have, in the simplified set. */
  const chars = Object.keys(animcjk.sets.hans).filter((char) => strokeCounts[char] !== undefined);
  const result = buildBreakdowns({
    chars,
    ...sources,
    labels: committedLabels,
    origins: readJson(COMPONENTS, 'origins.json').origins,
    glyphs: readJson(SOURCE, 'wiktionary-glyphs.json').glyphs,
    loans: readJson(COMPONENTS, 'loans.json'),
    stories: readJson(COMPONENTS, 'stories.json').stories,
  });

  /** The trees of a few characters, with the stroke lines and `stories` in place of the committed stories. */
  const withStories = (stories, options = {}) =>
    buildBreakdowns({
      chars: [...'局命勝稽勢陸朕令句尸口腻姜汩'],
      ...sources,
      medians: readJson(SOURCE, 'stroke-medians.json').medians,
      labels: committedLabels,
      origins: readJson(COMPONENTS, 'origins.json').origins,
      glyphs: readJson(SOURCE, 'wiktionary-glyphs.json').glyphs,
      loans: readJson(COMPONENTS, 'loans.json'),
      stories,
      ...options,
    });
  const drawn = withStories(readJson(COMPONENTS, 'stories.json').stories);
  const treeOf = (char) => drawn.files[breakdownFileName(char)].p;

  it('split every part until it is one stroke', () => {
    // One expect for the whole set: an expect for each of the many parts is too slow for the timeout.
    const wrong = Object.values(result.index).flatMap((file) =>
      allParts(file.p)
        .filter((part) => Boolean(part.p) !== part.s.length > 1)
        .map((part) => `${file.c} > ${part.c}`),
    );
    expect(wrong).toEqual([]);
  });

  it('give each part strokes of its parent, and every stroke of a part to one of its parts', () => {
    const check = (char, strokes, parts) => {
      const inside = new Set(parts.flatMap((part) => part.s));
      expect([...inside].sort((a, b) => a - b), char).toEqual(strokes);
      for (const part of parts) if (part.p) check(char, part.s, part.p);
    };
    for (const file of Object.values(result.index)) {
      if (file.p) check(file.c, range(0, strokeCounts[file.c] - 1), file.p);
    }
  });

  it('hold one line of our own words for each story, with no Wiktionary text', () => {
    const { stories } = readJson(COMPONENTS, 'stories.json');
    const { loans } = readJson(COMPONENTS, 'loans.json');
    // A line of the review pass (#618) is { story, reason }.
    const text = (line) => (line !== null && typeof line === 'object' ? line.story : line);
    for (const [char, value] of Object.entries({ ...stories, ...loans })) {
      if (typeof value === 'object') expect(value.reason, char).toBeTruthy();
      const line = text(value);
      expect(typeof line, char).toBe('string');
      expect(line, char).not.toMatch(/\n|Pictogram \(|Ideogram \(|compound \(|形聲|會意|象形|OC \*/);
    }
  });

  it('give each meaning tree part only strokes of its parent', () => {
    // One expect for the whole set: an expect for each stroke is too slow under the full run.
    const wrong = [];
    const check = (char, strokes, parts) => {
      for (const part of parts) {
        if (part.s.some((stroke) => !strokes.includes(stroke))) wrong.push(`${char} > ${part.c}`);
        if (part.p) check(char, part.s, part.p);
      }
    };
    for (const file of Object.values(result.files)) {
      if (file.p) check(file.c, range(0, strokeCounts[file.c] - 1), file.p);
    }
    expect(wrong).toEqual([]);
  });

  it('record each review with the hash of a node, a verdict, a date and a story line', () => {
    const { reviews } = readJson(COMPONENTS, 'reviews.json');
    const { stories } = readJson(COMPONENTS, 'stories.json');
    for (const [char, review] of Object.entries(reviews)) {
      expect(review.hash, char).toMatch(/^[0-9a-f]{16}$/);
      expect(VERDICTS, char).toContain(review.verdict);
      expect(review.date, char).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      if (review.verdict === 'flagged') continue;
      const line = stories[char];
      const story = typeof line === 'object' ? line?.story : line;
      expect(story, char).toBeTruthy();
      expect(storyWords(story), char).toBeLessThanOrEqual(STORY_WORDS);
    }
  });

  it('match a part to strokes in two places only when they draw it stroke by stroke', () => {
    const top = (char) => treeOf(char).map((p) => `${p.c} ${p.r}`);
    // 朕 is 月 and the top of 劵.
    expect(top('勝')).toEqual(['朕 sound', '力 meaning']);
    // 禾 and 尤 have the 9 strokes of 頁, but they do not draw it.
    expect(top('稽')).toEqual(['禾 shape', '尤 shape', '旨 sound']);
  });

  it('show 句 in 局 and 令 in 命, by our reading of the strokes', () => {
    expect(treeOf('局').map((p) => [p.c, p.r, p.s])).toEqual([['尸', 'meaning', [0, 1, 2]], ['句', 'sound', [3, 4, 5, 6]]]);
    expect(treeOf('命').map((p) => [p.c, p.r, p.s])).toEqual([['令', 'sound', [0, 1, 2, 6, 7]], ['口', 'meaning', [3, 4, 5]]]);
  });

  it('open no shape, and give it no story of a compound', () => {
    const open = [];
    const visit = (top, parts) => {
      for (const part of parts ?? []) {
        if (part.r === 'shape' && part.p) open.push(`${top} > ${part.c}`);
        visit(top, part.p);
      }
    };
    for (const file of [...Object.values(drawn.files), ...Object.values(result.files)]) visit(file.c, file.p);
    expect(open).toEqual([]);
  });

  it('open a part into the older forms that its origin names, in that origin only', () => {
    const planting = treeOf('勢')[0];
    // 圥 is a corrupted 木 here, not the "mushroom" that gives 坴 its sound.
    expect(planting.p.map((p) => [p.c, p.w, p.l, p.r, p.s])).toEqual([
      ['圥', '木', 'sapling', 'meaning', range(0, 4)],
      ['土', undefined, 'earth', 'meaning', range(5, 7)],
      ['丸', '丮', 'kneeling person', 'meaning', range(8, 10)],
    ]);
    expect(planting.p.every((p) => !p.y || p.c === '土')).toBe(true);
    const sound = treeOf('陸').find((p) => p.c === '坴');
    expect([sound.r, sound.p.map((p) => p.c)]).toEqual(['sound', ['圥', '土']]);
  });

  it('list a node that says no source settles it, though Wiktionary gives its origin', () => {
    const line = { story: UNSOLVED_STORY, reason: 'test' };
    const list = (story) => withStories({ 局: story }).falselyUnsolved;
    expect(list(line)).toEqual(['局: 尸 + 句']);
    expect(list({ ...line, disputed: 'a quote' })).toEqual([]);
    expect(list('A body 尸')).toEqual([]);
    // Wiktionary says that 尸 is a picture.
    expect(withStories({ 尸: line }).falselyUnsolved).toEqual(['尸: picture']);
  });

  it('leave no node of the committed files with a false line of an unsolved node', () => {
    expect(result.falselyUnsolved).toEqual([]);
  });

  it('match the 肉 of an origin to the drawn 月, as flesh', () => {
    expect(treeOf('腻')[0]).toMatchObject({ c: '月', w: '⺼', r: 'meaning', l: 'flesh' });
  });

  it('give a sound part that is a side form the pinyin of its full form', () => {
    // Make Me a Hanzi reads 𦍌 as rèn.
    expect(treeOf('姜')[0]).toMatchObject({ c: '𦍌', r: 'sound', y: 'yáng' });
  });

  it('give a sound part that is a word its own pinyin, not that of a look-alike', () => {
    // 曰 looks like 日, and 汩 took the rì of 日 (#685).
    const { files } = withStories(readJson(COMPONENTS, 'stories.json').stories, { words: new Set(['曰']) });
    expect(files[breakdownFileName('汩')].p[1]).toMatchObject({ c: '曰', r: 'sound', y: 'yuē' });
  });

  it('give 凶 and 丷 a learner label, not the dictionary sense', () => {
    expect(committedLabels.labels['凶']).toBe('fierce');
    expect(firstSense(entries.get('凶').definition)).toBe('culprit');
    expect(committedLabels.labels['丷']).toBeTruthy();
  });
});

describe('wordCharsOf', () => {
  it('gives the characters of one-character entries, but not a radical or a side form', () => {
    const words = [
      { simp: '曰', trad: '曰', meaning: 'to speak/to say' },
      { simp: '氵', trad: '氵', meaning: '"water" radical in Chinese characters (Kangxi radical 85), occurring' },
      { simp: '辶', trad: '辶', meaning: 'to walk (side part of split character)' },
      { simp: '纟', trad: '糹', meaning: '"silk" radical in Chinese characters (Kangxi radical 120), occurring' },
      { simp: '鸡', trad: '雞', meaning: 'fowl/chicken' },
      { simp: '朋友', trad: '朋友', meaning: 'friend' },
    ];
    expect([...wordCharsOf(words)].sort()).toEqual(['曰', '雞', '鸡'].sort());
  });
});

describe('parseIds', () => {
  it('parses a nested sequence with an unnamed piece', () => {
    expect(parseIds('⿰亻⿱？口')).toEqual({
      op: '⿰',
      ids: '⿰亻⿱？口',
      children: [
        { char: '亻' },
        { op: '⿱', ids: '⿱？口', children: [{ char: null }, { char: '口' }] },
      ],
    });
  });

  it('fails on a malformed sequence', () => {
    expect(() => parseIds('⿰亻')).toThrow(/malformed/);
    expect(() => parseIds('亻口')).toThrow(/malformed/);
  });
});

describe('labels', () => {
  it('takes the first sense of a definition', () => {
    expect(firstSense('culprit; murder; bad, sad')).toBe('culprit');
    expect(firstSense('(archaic) table')).toBe('table');
    expect(firstSense('')).toBeNull();
    expect(firstSense(undefined)).toBeNull();
  });
});

describe('compareWithWiktionary', () => {
  /** A breakdown with these top-level parts. */
  const tree = (c, parts) => ({ c, p: parts.map((part, i) => ({ c: part, s: [i], l: null })) });

  it('lists a character whose top-level parts differ from its composition', () => {
    const result = compareWithWiktionary([tree('好', ['女', '子']), tree('丑', ['𠃌', '丨', '一', '一'])], {
      好: '⿰女子',
      丑: '⿴ユ十(HJKTV) or ⿻彐丨(G)',
    });
    expect(result.differences).toEqual([
      { char: '丑', parts: ['𠃌', '丨', '一', '一'], composition: '⿴ユ十(HJKTV) or ⿻彐丨(G)', tops: ['丑'], strokes: true },
    ]);
  });

  it('compares every named part at every level, once for each split', () => {
    const part = (c, parts = null) => ({ c, s: [0, 1], l: null, ...(parts ? { p: parts } : {}) });
    // 賣 splits wrongly into 士 + 貝 in 續 and in 讀. 糹 and the piece with no name are not compared.
    const sells = () => part('賣', [part('士', [part('十'), part('一')]), part('貝')]);
    const breakdowns = [
      { c: '續', p: [part('糹'), sells()] },
      { c: '讀', p: [part('訁'), sells()] },
      { c: '买', p: [part(null, [part('一'), part('丨')]), part('头')] },
    ];
    const result = compareWithWiktionary(breakdowns, {
      續: '⿰糹賣',
      讀: '⿰言賣',
      賣: '⿱士買',
      士: '⿱十一',
      买: '⿱乛头',
    });
    expect(result.differences).toEqual([
      { char: '賣', parts: ['士', '貝'], composition: '⿱士買', tops: ['續', '讀'], strokes: false },
      { char: '买', parts: [null, '头'], composition: '⿱乛头', tops: ['买'], strokes: false },
    ]);
  });

  it('marks a split into strokes, which can name no wrong part', () => {
    const stroke = (c, i) => ({ c, s: [i], l: null });
    const mouth = { c: '口', p: [stroke('丨', 0), stroke('𠃍', 1), stroke('一', 2)] };
    const result = compareWithWiktionary([mouth], { 口: '⿱冂一' });
    expect(result.differences.map((d) => d.strokes)).toEqual([true]);
  });

  it('treats a side form and its full form as the same part', () => {
    const result = compareWithWiktionary(
      [tree('你', ['亻', '尔']), tree('肌', ['月', '几']), tree('泳', ['氵', '永']), tree('帅', ['刂', '巾'])],
      { 你: '⿰人尔', 肌: '⿰⺼几', 泳: '⿰水永', 帅: '⿰リ巾' },
    );
    expect(result.differences).toEqual([]);
  });

  it('treats the code point of a variant shape that only components use as its character', () => {
    const result = compareWithWiktionary(
      [tree('月', ['⺆', '二']), tree('妇', ['女', '彐']), tree('节', ['艹', '卩']), tree('變', ['䜌', '攵'])],
      { 月: '⿵⺆𠄠', 妇: '⿰女𫜹', 节: '⿱艹𰆊', 變: '⿱龻攵' },
    );
    expect(result.differences).toEqual([]);
  });

  it('matches a part that one side splits, when its own composition gives the parts of the other side', () => {
    const compositions = { 劳: '⿱𫇦力', 𫇦: '⿱艹冖', 器: '⿱哭吅', 哭: '⿱吅犬', 㗊: '⿱吅吅', 獄: '⿰狺犬' };
    const result = compareWithWiktionary(
      [tree('劳', ['艹', '冖', '力']), tree('器', ['㗊', '犬']), tree('獄', ['犭', '訧'])],
      compositions,
    );
    expect(result.differences.map((d) => d.char)).toEqual(['獄']);
  });

  it('lists a character with no composition, or with one that does not parse, apart', () => {
    const result = compareWithWiktionary([tree('好', ['女', '子']), tree('丐', ['一', '丏'])], { 好: '⿰女' });
    expect(result).toEqual({ differences: [], absent: ['丐'], malformed: ['好'] });
  });

  it('keeps two characters with the same shape apart', () => {
    const result = compareWithWiktionary([tree('皇', ['白', '玉']), tree('明', ['日', '肉'])], {
      皇: '⿱白王',
      明: '⿰日月',
    });
    expect(result.differences.map((d) => d.char)).toEqual(['皇', '明']);
  });

  it('matches no parts to a composition that takes one part away from another', () => {
    const result = compareWithWiktionary([tree('即', ['艮', '㇒'])], { 即: '㇯艮㇒' });
    expect(result.differences.map((d) => d.char)).toEqual(['即']);
  });

  it('lists an empty composition as one that does not parse', () => {
    expect(compareWithWiktionary([tree('好', ['女', '子'])], { 好: '' }).malformed).toEqual(['好']);
  });

  it('reads a composition with a space before its regions or after a comma', () => {
    const result = compareWithWiktionary([tree('倦', ['亻', '巻'])], { 倦: '⿰亻卷 (GTKV), ⿰亻巻 (J)' });
    expect(result).toEqual({ differences: [], absent: [], malformed: [] });
  });
});

describe('wiktionaryComposition', () => {
  const gloss = (text) => ({ word: '好', pos: 'character', senses: [{ glosses: [text] }] });

  it('takes the ids of the Han char template', () => {
    const entry = {
      word: '赤',
      pos: 'character',
      head_templates: [{ name: 'Han char', args: { rn: '155', ids: '⿱土⿻小丿(GTJKV),⿱土⿻小丨(H)' } }],
      senses: [{ glosses: ['赤 (Kangxi radical 155, composition ⿱土⿻小丿(GTJKV) or ⿱土⿻小丨(H))'] }],
    };
    expect(wiktionaryComposition(entry)).toBe('⿱土⿻小丿(GTJKV),⿱土⿻小丨(H)');
  });

  it('takes the composition of the gloss when no template has it', () => {
    expect(wiktionaryComposition(gloss('好 (Kangxi radical 38, 女+3, 6 strokes, composition ⿰女子)'))).toBe('⿰女子');
    expect(wiktionaryComposition(gloss('今 (6 strokes, composition ⿱亽㇇(G) or ⿱亼㇇(HTJKV))'))).toBe(
      '⿱亽㇇(G) or ⿱亼㇇(HTJKV)',
    );
  });

  it('gives null for an entry that is not a character, or that has no composition', () => {
    expect(wiktionaryComposition({ ...gloss('composition ⿰女子)'), pos: 'noun' })).toBeNull();
    expect(wiktionaryComposition(gloss('好 (Kangxi radical 38, 6 strokes)'))).toBeNull();
  });
});

describe('cedictTradOf', () => {
  it('gives the traditional forms of each simplified one-character entry', () => {
    const words = [
      { simp: '发', trad: '發', meaning: 'to send out' },
      { simp: '发', trad: '髮', meaning: 'hair' },
      { simp: '曰', trad: '曰', meaning: 'to speak/to say' },
      { simp: '鸡', trad: '雞', meaning: 'fowl/chicken' },
      { simp: '朋友', trad: '朋友', meaning: 'friend' },
    ];
    expect(cedictTradOf(words)).toEqual({ 发: ['發', '髮'], 鸡: ['雞'] });
  });

  it('gives no traditional form to a character that is its own traditional form too', () => {
    // 僵 took over 殭 in a merge, and keeps an origin of its own.
    const words = [
      { simp: '僵', trad: '僵', meaning: 'rigid' },
      { simp: '僵', trad: '殭', meaning: 'dead body' },
    ];
    expect(cedictTradOf(words)).toEqual({});
  });
});

