import { describe, it, expect } from 'vitest';
import {
  evidenceOf,
  isTypelessShape,
  nodeHash,
  nodesOf,
  recordVerdicts,
  reviewCounts,
  reviewQueue,
  unmappedNodes,
  unmappedShapes,
} from './meaningReview';

/**
 * Breakdown files in the shape of the build: 他 = 亻 + 也, 地 = 土 + 也, 池 =
 * 氵 + 也, 也 alone. 也 is in 4 trees, 亻 土 氵 in 1 each.
 */
const files = {
  '4ed6': {
    c: '他',
    k: 'pictophonetic',
    p: [
      { c: '亻', s: [0, 1], l: 'person', r: 'meaning', k: 'pictographic', t: 'A person standing' },
      { c: '也', s: [2, 3, 4], l: 'also', y: 'yě', r: 'sound', k: 'pictographic', t: 'A snake' },
    ],
  },
  '5730': {
    c: '地',
    k: 'pictophonetic',
    p: [
      { c: '土', s: [0, 1, 2], l: 'earth', r: 'meaning', k: 'pictographic' },
      { c: '也', s: [3, 4, 5], l: 'also', y: 'yě', r: 'sound', k: 'pictographic', t: 'A snake' },
    ],
  },
  '6c60': {
    c: '池',
    k: 'pictophonetic',
    p: [
      { c: '氵', s: [0, 1, 2], l: 'water', r: 'meaning', k: 'pictographic' },
      { c: '也', s: [3, 4, 5], l: 'also', y: 'yě', r: 'sound', k: 'pictographic', t: 'A snake' },
    ],
  },
  '4e5f': { c: '也', p: null, k: 'pictographic', t: 'A snake' },
};

const node = (c, list = nodesOf(files)) => list.find((n) => n.c === c);

describe('nodesOf', () => {
  it('gives one node for each character, with its reach and the HSK characters that hold it', () => {
    const list = nodesOf(files);
    expect(list.map((n) => n.c).sort()).toEqual(['也', '亻', '他', '地', '土', '氵', '池'].sort());
    expect(node('也', list)).toMatchObject({ reach: 4, holders: ['也', '他', '地', '池'] });
    expect(node('亻', list)).toMatchObject({ reach: 1, holders: ['他'] });
  });

  it('gives the strokes of a part from the start of its parent', () => {
    const nested = {
      a: {
        c: '照',
        k: 'pictophonetic',
        p: [
          { c: '昭', s: [0, 1, 2, 3, 4, 5, 6, 7, 8], l: 'bright', r: 'sound', k: 'pictophonetic', p: [
            { c: '日', s: [0, 1, 2, 3], l: 'sun', r: 'meaning' },
            { c: '召', s: [4, 5, 6, 7, 8], l: 'summon', y: 'zhào', r: 'sound' },
          ] },
          { c: '灬', s: [9, 10, 11, 12], l: 'fire', r: 'meaning' },
        ],
      },
      b: {
        c: '昭',
        k: 'pictophonetic',
        p: [
          { c: '日', s: [0, 1, 2, 3], l: 'sun', r: 'meaning' },
          { c: '召', s: [4, 5, 6, 7, 8], l: 'summon', y: 'zhào', r: 'sound' },
        ],
      },
    };
    // 昭 at the top of its own file, and inside 照 at strokes 0-8: one level.
    const shown = node('昭', nodesOf(nested)).levels.map((l) => l.p);
    expect(shown[0]).toEqual(shown.at(-1));
  });

  it('gives where each level is drawn: the HSK character, the strokes of the node and of its parts', () => {
    const 也 = node('也');
    expect(也.drawn).toHaveLength(也.levels.length);
    expect(也.drawn).toContainEqual({ top: '也', s: null, p: [] });
    // As a part, the first tree that holds it draws it: 地 (the key 5730 comes first).
    expect(也.drawn).toContainEqual({ top: '地', s: [3, 4, 5], p: [] });
    expect(node('他').drawn).toEqual([{ top: '他', s: null, p: [{ c: '亻', s: [0, 1] }, { c: '也', s: [2, 3, 4] }] }]);
  });

  it('gives where each level appears: its role in each parent, with the trees and one example', () => {
    const 也 = node('也');
    const uses = 也.uses.flat();
    expect(uses).toContainEqual({ role: null, trees: 1, example: '也' });
    expect(uses).toContainEqual({ role: 'sound', trees: 3, example: '地' });
    expect(也.uses).toHaveLength(也.levels.length);
  });

  it('leaves out a stroke and a part with no character', () => {
    const withStrokes = {
      a: { c: '十', k: 'ideographic', p: [{ c: null, s: [0], l: null, r: 'unexplained' }, { c: '丨', s: [1], l: 'line', r: 'shape' }] },
    };
    expect(nodesOf(withStrokes).map((n) => n.c)).toEqual(['十', '丨']);
  });
});

describe('nodeHash', () => {
  const level = { k: 'pictophonetic', t: 'A story', l: 'also', y: 'yě', p: [{ c: '亻', r: 'meaning', s: [0, 1], l: 'person' }] };

  it('does not change with the order of the levels or a repeated level', () => {
    const other = { ...level, l: 'too' };
    expect(nodeHash([level, other])).toBe(nodeHash([other, level, level]));
  });

  it('changes when one field changes', () => {
    const base = nodeHash([level]);
    expect(nodeHash([{ ...level, k: 'ideographic' }])).not.toBe(base);
    expect(nodeHash([{ ...level, t: 'Another story' }])).not.toBe(base);
    expect(nodeHash([{ ...level, l: 'too' }])).not.toBe(base);
    expect(nodeHash([{ ...level, y: undefined }])).not.toBe(base);
    expect(nodeHash([{ ...level, p: [{ ...level.p[0], r: 'sound' }] }])).not.toBe(base);
    expect(nodeHash([{ ...level, p: [{ ...level.p[0], s: [0, 2] }] }])).not.toBe(base);
    expect(nodeHash([{ ...level }])).toBe(base);
  });

  it('changes the hash of a node when its story changes in the files', () => {
    const told = structuredClone(files);
    told['4e5f'].t = 'A snake, borrowed for “also”';
    expect(node('也', nodesOf(told)).hash).not.toBe(node('也').hash);
    expect(node('土', nodesOf(told)).hash).toBe(node('土').hash);
  });
});

describe('reviewQueue', () => {
  const nodes = nodesOf(files);
  const chars = (queue) => queue.map((n) => n.c);

  it('gives the nodes by reach, the most first', () => {
    expect(chars(reviewQueue(nodes))[0]).toBe('也');
  });

  it('gives the nodes with a gap row first in each band of reach', () => {
    const gaps = [{ type: 'no story', char: '土', part: '土', detail: '', chars: ['地'] }];
    const queue = chars(reviewQueue(nodes, { gaps }));
    expect(queue[0]).toBe('也');
    expect(queue[1]).toBe('土');
  });

  it('gives the nodes of open part reports first', () => {
    const reports = [{ char: '池', parent: '池', part: '氵', reportedAt: '2026-12-01T10:00:00.000Z' }];
    expect(chars(reviewQueue(nodes, { reports }))[0]).toBe('池');
  });

  it('leaves out a node with a review of its current hash, and gives back a stale one', () => {
    const record = { 也: { hash: node('也').hash, verdict: 'ok', date: '2026-12-04' } };
    expect(chars(reviewQueue(nodes, { record }))).not.toContain('也');
    const stale = { 也: { ...record.也, hash: 'old' } };
    expect(chars(reviewQueue(nodes, { record: stale }))[0]).toBe('也');
  });

  it('leaves out a flagged node until its hash changes', () => {
    const record = { 也: { hash: node('也').hash, verdict: 'flagged', date: '2026-12-04' } };
    expect(chars(reviewQueue(nodes, { record }))).not.toContain('也');
  });

  it('gives back a reviewed node with a part report after its review', () => {
    const record = { 池: { hash: node('池').hash, verdict: 'ok', date: '2026-11-30' } };
    const reports = [{ char: '池', parent: '池', part: '氵', reportedAt: '2026-12-01T10:00:00.000Z' }];
    expect(chars(reviewQueue(nodes, { record, reports }))[0]).toBe('池');
    const answered = { 池: { ...record.池, date: '2026-12-02' } };
    expect(chars(reviewQueue(nodes, { record: answered, reports }))).not.toContain('池');
  });

  it('gives a batch of the set size', () => {
    expect(reviewQueue(nodes, { limit: 2 })).toHaveLength(2);
    expect(reviewQueue(nodes)).toHaveLength(nodes.length);
  });
});

describe('evidenceOf', () => {
  const sources = {
    glyphs: { 也: { liushu: ['p'], loan: true, text: 'Pictogram (象形) – a snake.' } },
    entries: new Map([['也', { character: '也', definition: 'also', pinyin: ['yě'], decomposition: '？', etymology: { type: 'pictographic', hint: 'A snake' } }]]),
    animcjk: { sets: { hans: { 也: '也.⿻乜:2𠃊1' }, hant: {} } },
    gaps: [{ type: 'no story', char: '也', part: '也', detail: '', chars: ['也', '他'] }],
    reports: [{ char: '他', parent: '他', part: '也', reportedAt: '2026-12-01T10:00:00.000Z' }],
  };

  it('gives the level, the sources, the gap rows, the part reports and 3 HSK characters', () => {
    const evidence = evidenceOf(node('也'), sources);
    expect(evidence).toMatchObject({
      c: '也',
      reach: 4,
      levels: node('也').levels,
      wiktionary: sources.glyphs.也,
      makeMeAHanzi: { definition: 'also', pinyin: ['yě'], etymology: { type: 'pictographic', hint: 'A snake' } },
      animcjk: { hans: '也.⿻乜:2𠃊1' },
      gaps: [{ type: 'no story', part: '也', detail: '' }],
      examples: ['也', '他', '地'],
    });
    expect(evidenceOf(node('他'), sources).reports).toEqual([{ part: '也', reportedAt: '2026-12-01T10:00:00.000Z' }]);
  });

  it('gives null for a source with no entry', () => {
    expect(evidenceOf(node('土'), sources)).toMatchObject({ wiktionary: null, makeMeAHanzi: null, animcjk: {} });
  });
});

describe('recordVerdicts', () => {
  const nodes = nodesOf(files);
  const stories = { 也: 'A snake', 亻: 'A person standing', 氵: 'Water' };

  it('records the hash, the date and the verdict of each node of the batch', () => {
    const { record, problems } = recordVerdicts({
      record: { 土: { hash: 'x', verdict: 'ok', date: '2026-12-01' } },
      nodes,
      verdicts: { 也: 'changed', 亻: 'ok', 氵: 'flagged' },
      stories,
      date: '2026-12-04',
    });
    expect(problems).toEqual([]);
    expect(record).toEqual({
      土: { hash: 'x', verdict: 'ok', date: '2026-12-01' },
      也: { hash: node('也').hash, verdict: 'changed', date: '2026-12-04' },
      亻: { hash: node('亻').hash, verdict: 'ok', date: '2026-12-04' },
      氵: { hash: node('氵').hash, verdict: 'flagged', date: '2026-12-04' },
    });
  });

  it('gives a problem for a wrong verdict, a node with no verdict and a node that no tree holds', () => {
    const { problems } = recordVerdicts({
      record: {},
      nodes,
      verdicts: { 也: 'good', 亻: undefined, 龘: 'ok' },
      stories,
      date: '2026-12-04',
    });
    expect(problems).toEqual([
      '也: the verdict must be ok, changed or flagged, not "good"',
      '亻: the verdict must be ok, changed or flagged, not "undefined"',
      '龘: no meaning tree holds this node',
    ]);
  });

  it('gives a problem for an accepted node with no story line, or a story that is too long', () => {
    const long = 'A snake that coils on the ground and lifts its head to look around the field for food';
    const { problems } = recordVerdicts({
      record: {},
      nodes,
      verdicts: { 也: 'ok', 土: 'changed', 氵: 'flagged' },
      stories: { 也: long },
      date: '2026-12-04',
    });
    expect(problems).toEqual([
      '也: the story has 18 words, and the most is 15',
      '土: an accepted node needs a line in stories.json',
    ]);
  });
});

describe('unmappedShapes', () => {
  // 前 drawn as the shapes 䒑 月 刂, with a story of its old parts 止 and 舟.
  const level = (t, p = ['䒑', '月', '刂']) => ({ k: 'ideographic', t, p: p.map((c) => ({ c, r: 'shape' })) });

  it('gives the shapes that a story of undrawn parts does not name', () => {
    expect(unmappedShapes('前', level('A foot 止 on a boat 舟 moving forward'))).toEqual(['䒑', '月', '刂']);
    expect(unmappedShapes('前', level('A foot 止, now 䒑, on a boat 舟, now 月'))).toEqual(['刂']);
  });

  it('gives none when the story names each shape', () => {
    expect(unmappedShapes('前', level('A foot 止, now 䒑, on a boat 舟, now 月; a knife 刂 added later.'))).toEqual([]);
  });

  it('gives none when the story names only drawn parts, or no part', () => {
    expect(unmappedShapes('前', level('A knife 刂 under 䒑'))).toEqual([]);
    expect(unmappedShapes('前', level('Origin not known.'))).toEqual([]);
  });

  it('does not count the node itself or the form that the story comes from', () => {
    const 见 = { k: 'simplified', t: 'Simplified from 見 by its cursive form; 见 is short.', p: [{ c: '冂', r: 'shape' }, { c: '儿', r: 'shape' }] };
    expect(unmappedShapes('见', 见)).toEqual([]);
    expect(unmappedShapes('勾', level('A variant of 句', ['勹', '厶']))).toEqual([]);
  });

  it('gives none at a level with no shapes', () => {
    const 辶 = { k: 'pictographic', t: 'From 辵: a foot 止 on a road 彳.', p: [] };
    const 照 = { k: 'pictophonetic', t: 'Fire 灬 for light; 昭 gave the sound, from 召.', p: [{ c: '昭', r: 'sound' }, { c: '灬', r: 'meaning' }] };
    expect(unmappedShapes('辶', 辶)).toEqual([]);
    expect(unmappedShapes('照', 照)).toEqual([]);
  });
});

describe('recordVerdicts and unmapped shapes', () => {
  const 前 = {
    '524d': {
      c: '前',
      k: 'ideographic',
      t: 'A foot 止 on a boat 舟 moving forward',
      p: [
        { c: '䒑', s: [0, 1, 2], l: 'horns', r: 'shape' },
        { c: '刖', s: [3, 4, 5, 6, 7, 8], l: 'cut off', r: 'shape' },
      ],
    },
  };

  it('gives a problem for an accepted node whose story leaves a shape unmapped', () => {
    const { problems } = recordVerdicts({
      record: {},
      nodes: nodesOf(前),
      verdicts: { 前: 'ok' },
      stories: { 前: 'A foot 止 on a boat 舟 moving forward' },
      date: '2026-12-04',
    });
    expect(problems).toEqual([
      '前: the story names parts that are not drawn, so it must name each shape too. It does not name 䒑 刖',
    ]);
  });

  it('gives the reviewed nodes with unmapped shapes, and skips stale and flagged ones', () => {
    const nodes = nodesOf(前);
    const hash = nodes.find((n) => n.c === '前').hash;
    expect(unmappedNodes(nodes, { 前: { hash, verdict: 'ok', date: '2026-12-04' } })).toEqual(['前: 䒑 刖']);
    expect(unmappedNodes(nodes, { 前: { hash: 'old', verdict: 'ok', date: '2026-12-04' } })).toEqual([]);
    expect(unmappedNodes(nodes, { 前: { hash, verdict: 'flagged', date: '2026-12-04' } })).toEqual([]);
  });

  it('records a flag of such a node', () => {
    const { problems } = recordVerdicts({ record: {}, nodes: nodesOf(前), verdicts: { 前: 'flagged' }, date: '2026-12-04' });
    expect(problems).toEqual([]);
  });
});

describe('isTypelessShape', () => {
  const level = (k) => ({ k, t: null, p: [] });
  const shapeNode = (k, roles) => ({ levels: [level(k)], uses: [roles.map((role) => ({ role, trees: 1 }))] });

  it('holds a node with no type that each parent holds as a shape or an empty part', () => {
    expect(isTypelessShape(shapeNode(null, ['shape']))).toBe(true);
    expect(isTypelessShape(shapeNode(null, ['shape', 'empty']))).toBe(true);
  });

  it('does not hold a typeless character with a role of its own, or its own tree', () => {
    expect(isTypelessShape(shapeNode(null, ['sound', 'shape']))).toBe(false);
    expect(isTypelessShape(shapeNode(null, [null]))).toBe(false);
    expect(isTypelessShape(shapeNode(null, []))).toBe(false);
  });

  it('does not hold a node with an origin type', () => {
    expect(isTypelessShape(shapeNode('pictographic', ['shape']))).toBe(false);
  });
});

describe('reviewCounts', () => {
  it('counts the reviewed, stale, flagged and unreviewed nodes', () => {
    const nodes = nodesOf(files);
    const record = {
      也: { hash: node('也').hash, verdict: 'ok', date: '2026-12-04' },
      亻: { hash: 'old', verdict: 'ok', date: '2026-12-01' },
      氵: { hash: node('氵').hash, verdict: 'flagged', date: '2026-12-04' },
    };
    expect(reviewCounts(nodes, record)).toEqual({ reviewed: 1, stale: 1, flagged: 1, unreviewed: 4 });
  });
});
