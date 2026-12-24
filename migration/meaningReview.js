/**
 * The pure rules of the manual review pass of the meaning trees (#618). It
 * reads and writes no file: review-meanings.js runs the build in memory and
 * gives it the breakdown files, the gaps and the record.
 *
 * A **node** is one character of a meaning tree at its own level: its type,
 * its parts with their roles and strokes, its label, its pinyin and its story.
 * A character holds one node in every tree, so one review covers each tree
 * that holds it. A **review** is one verdict on one node, recorded with the
 * hash of the node: a change to the node makes the review stale. The **reach**
 * of a node is the number of HSK characters whose meaning tree holds it.
 *
 * See components/REVIEW.md for the steps and the rubric.
 */

const crypto = require('crypto');

const VERDICTS = ['ok', 'changed', 'flagged'];

/** The longest story, in words. Provisional: the pilot batch tests it. */
const STORY_WORDS = 15;

/** The size of a batch after the pilot. */
const BATCH_SIZE = 500;

const compareText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * What the learner sees of one node where one tree holds it: `{ k, t, l, y,
 * p }`. `p` gives each part with its role, its label, its pinyin and its
 * strokes from the start of the node, so that the same level in two trees
 * gives the same value. A part's own type and story belong to its own node.
 */
function levelOf(part, top = false) {
  const strokes = top ? null : part.s;
  const at = (s) => (strokes ? s.map((x) => strokes.indexOf(x)) : s);
  return {
    k: part.k ?? null,
    t: part.t ?? null,
    ...(top ? {} : { l: part.l ?? null, y: part.y ?? null }),
    p: (part.p ?? []).map((child) => ({
      c: child.c ?? null,
      r: child.r ?? null,
      s: at(child.s),
      l: child.l ?? null,
      y: child.y ?? null,
      ...(child.w ? { w: child.w } : {}),
      ...(child.x ? { x: true } : {}),
    })),
  };
}

/** The JSON of a value with its keys in order, so that one value gives one text. */
function stable(value) {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
  if (value && typeof value === 'object') {
    const keys = Object.keys(value).filter((k) => value[k] !== undefined).sort();
    return `{${keys.map((k) => `${JSON.stringify(k)}:${stable(value[k])}`).join(',')}}`;
  }
  return JSON.stringify(value ?? null);
}

/** The hash of a node: its distinct levels, in any order. */
function nodeHash(levels) {
  const texts = [...new Set(levels.map(stable))].sort();
  return crypto.createHash('sha256').update(texts.join('\n')).digest('hex').slice(0, 16);
}

/** Where one level is drawn: the HSK character, the strokes of the node in it (null for all) and of its parts. */
const drawnOf = (part, top, isTop) => ({
  top,
  s: isTop ? null : part.s,
  p: (part.p ?? []).filter((child) => child.c).map((child) => ({ c: child.c, s: child.s })),
});

/**
 * The nodes of the breakdown files: `[{ c, levels, drawn, uses, hash, reach,
 * holders }]`. `levels` holds each distinct level of the node, and `drawn`
 * gives the first place that draws each one, for its picture. `uses` tells
 * where each level appears: `[{ role, trees, example }]`, one entry for each
 * role in a parent (null for the node's own tree), the most trees first.
 * `holders` gives the HSK characters whose tree holds the node, in code
 * point order. A part written for another form (月 for ⺼, 丁 for 丂) is a
 * level of the node of that form.
 */
function nodesOf(files) {
  const byChar = new Map();
  const add = (part, top, isTop) => {
    const c = part.c;
    if (!byChar.has(c)) byChar.set(c, { c, levels: new Map(), holders: new Set() });
    const n = byChar.get(c);
    const level = levelOf(part, isTop);
    const text = stable(level);
    // The node's own file draws its level best: it comes first.
    if (!n.levels.has(text)) n.levels.set(text, { level, drawn: drawnOf(part, top, isTop), uses: new Map() });
    const entry = n.levels.get(text);
    // The node's own file draws its level best: it comes first.
    if (isTop && entry.drawn.top !== c) entry.drawn = drawnOf(part, top, isTop);
    const role = isTop ? null : part.r ?? null;
    if (!entry.uses.has(role)) entry.uses.set(role, { role, trees: new Set(), example: top });
    entry.uses.get(role).trees.add(top);
    n.holders.add(top);
  };
  // A part written for another form (月 for the flesh ⺼, 丁 for 丂 in 可)
  // shows the label and the story of that form, so it belongs to its node.
  const walk = (parts, top) => {
    for (const part of parts ?? []) {
      if (part.c) add(part.w ? { ...part, c: part.w } : part, top, false);
      walk(part.p, top);
    }
  };
  for (const file of Object.values(files)) {
    add(file, file.c, true);
    walk(file.p, file.c);
  }
  return [...byChar.values()].map((n) => {
    const sorted = [...n.levels.entries()].sort(([a], [b]) => compareText(a, b)).map(([, v]) => v);
    const levels = sorted.map((v) => v.level);
    const holders = [...n.holders].sort(compareText);
    const uses = sorted.map((v) =>
      [...v.uses.values()]
        .map((u) => ({ role: u.role, trees: u.trees.size, example: u.example }))
        .sort((a, b) => b.trees - a.trees),
    );
    return { c: n.c, levels, drawn: sorted.map((v) => v.drawn), uses, hash: nodeHash(levels), reach: holders.length, holders };
  });
}

/** reviewed, stale, flagged (a flag of the current hash) or unreviewed. */
function statusOf(node, record = {}) {
  const review = record[node.c];
  if (!review) return 'unreviewed';
  if (review.hash !== node.hash) return 'stale';
  return review.verdict === 'flagged' ? 'flagged' : 'reviewed';
}

/** The node of a part report: the level that shows the part. */
const reportNode = (report) => report.parent || report.char;

/** A part report that no review of the current node answers. */
function openReports(node, record = {}, reports = []) {
  const review = record[node.c];
  const current = review && review.hash === node.hash;
  return reports.filter(
    (r) => reportNode(r) === node.c && !(current && review.date >= String(r.reportedAt ?? '').slice(0, 10)),
  );
}

/** The band of a reach: 1, 2-3, 4-7, 8-15 and on. */
const bandOf = (reach) => Math.floor(Math.log2(Math.max(reach, 1)));

/**
 * The review queue: the nodes with no review or with a stale hash, and the
 * nodes with an open part report. Open part reports come first. Then the
 * nodes come in bands of reach, the most first, and in each band the nodes
 * with a gap row come first. `limit` cuts the queue to one batch.
 */
function reviewQueue(nodes, { record = {}, reports = [], gaps = [], limit = Infinity } = {}) {
  const gapChars = new Set(gaps.map((g) => g.char));
  const rows = nodes
    .map((node) => ({ node, open: openReports(node, record, reports).length > 0, status: statusOf(node, record) }))
    .filter(({ open, status }) => open || status === 'unreviewed' || status === 'stale');
  rows.sort(
    (a, b) =>
      b.open - a.open ||
      bandOf(b.node.reach) - bandOf(a.node.reach) ||
      gapChars.has(b.node.c) - gapChars.has(a.node.c) ||
      b.node.reach - a.node.reach ||
      compareText(a.node.c, b.node.c),
  );
  return rows.slice(0, limit).map(({ node }) => node);
}

/**
 * The evidence of one node for the session: its levels, the Wiktionary
 * record, the Make Me a Hanzi entry, the AnimCJK split of each set, its gap
 * rows, its open part reports and 3 HSK characters that hold it.
 */
function evidenceOf(node, { glyphs = {}, entries = new Map(), animcjk = {}, gaps = [], reports = [], record = {} }) {
  const mm = entries.get(node.c);
  const animcjkSplits = {};
  for (const [set, texts] of Object.entries(animcjk.sets ?? {})) if (texts[node.c]) animcjkSplits[set] = texts[node.c];
  // The node itself first when it is an HSK character, then the others.
  const examples = [...node.holders].sort((a, b) => (b === node.c) - (a === node.c)).slice(0, 3);
  return {
    c: node.c,
    reach: node.reach,
    levels: node.levels,
    wiktionary: glyphs[node.c] ?? null,
    makeMeAHanzi: mm
      ? { definition: mm.definition ?? null, pinyin: mm.pinyin ?? [], decomposition: mm.decomposition ?? null, etymology: mm.etymology ?? null }
      : null,
    animcjk: animcjkSplits,
    gaps: gaps.filter((g) => g.char === node.c).map(({ type, part, detail }) => ({ type, part, detail })),
    reports: openReports(node, record, reports).map(({ part, reason, reportedAt }) => ({
      part,
      ...(reason ? { reason } : {}),
      reportedAt,
    })),
    examples,
  };
}

/**
 * The record after a done batch: each node of `verdicts` gets its current
 * hash, the date and its verdict. A node with the verdict ok or changed needs
 * a line in the stories file (`stories`, character to text) of at most
 * STORY_WORDS words. Gives `{ record, problems }`. The caller writes nothing
 * when `problems` is not empty.
 */
function recordVerdicts({ record, nodes, verdicts, stories = {}, date }) {
  const byChar = new Map(nodes.map((n) => [n.c, n]));
  const next = { ...record };
  const problems = [];
  for (const [c, verdict] of Object.entries(verdicts)) {
    if (!VERDICTS.includes(verdict)) {
      problems.push(`${c}: the verdict must be ok, changed or flagged, not "${verdict}"`);
      continue;
    }
    const node = byChar.get(c);
    if (!node) {
      problems.push(`${c}: no meaning tree holds this node`);
      continue;
    }
    if (verdict !== 'flagged') {
      const story = stories[c];
      if (!story) {
        problems.push(`${c}: an accepted node needs a line in stories.json`);
        continue;
      }
      if (storyWords(story) > STORY_WORDS) {
        problems.push(`${c}: the story has ${storyWords(story)} words, and the most is ${STORY_WORDS}`);
        continue;
      }
      const unmapped = [...new Set(node.levels.flatMap((level) => unmappedShapes(c, level)))];
      if (unmapped.length) {
        problems.push(
          `${c}: the story names parts that are not drawn, so it must name each shape too. It does not name ${unmapped.join(' ')}`,
        );
        continue;
      }
    }
    next[c] = { hash: node.hash, verdict, date };
  }
  return { record: next, problems };
}

/** One Han character or radical form. */
const HAN = /[\p{Script=Han}\u2E80-\u2FDF\u31C0-\u31EF]/gu;

/**
 * The shapes of one level of node `c` that its story leaves unmapped. A story
 * that names a part that the level does not draw (止 and 舟 in 前) tells an
 * old form, and the learner sees other shapes (䒑 月 刂). The story must then
 * say what each shape was, so it names every shape part. Two names do not
 * count: the node itself, and the form that the story comes from ("Simplified
 * from 見", "a variant of 句"), which is the whole character and not a part.
 * A level with no shape parts gives none.
 */
function unmappedShapes(c, level) {
  const shapes = (level.p ?? []).filter((part) => part.r === 'shape' && part.c);
  if (!shapes.length || !level.t) return [];
  const named = new Set(level.t.match(HAN) ?? []);
  const sources = new Set([...level.t.matchAll(/\b(?:from|of)\s+(\S)/giu)].map((m) => m[1]));
  const drawn = new Set(level.p.map((part) => part.c));
  const undrawn = [...named].filter((n) => n !== c && !drawn.has(n) && !sources.has(n));
  if (!undrawn.length) return [];
  return [...new Set(shapes.map((part) => part.c).filter((n) => !named.has(n)))];
}

/**
 * The reviewed nodes whose story leaves a shape unmapped, as "c: shapes".
 * The build fails on them: a review recorded before the rule, or a story
 * changed after it, must not ship.
 */
function unmappedNodes(nodes, record = {}) {
  return nodes
    .filter((node) => statusOf(node, record) === 'reviewed')
    .map((node) => [node.c, [...new Set(node.levels.flatMap((level) => unmappedShapes(node.c, level)))]])
    .filter(([, shapes]) => shapes.length)
    .map(([c, shapes]) => `${c}: ${shapes.join(' ')}`)
    .sort(compareText);
}

/**
 * A shape with no origin type: no level of the node has a type, and each
 * parent holds it as a shape or an empty part (䒑 in 前). It takes no story
 * line, because the story of its parent says what it was (rule 16 of
 * REVIEW.md, decided 2026-12-17). A typeless character with a role of its
 * own (a sound or a meaning part) is no shape: it needs a line.
 */
function isTypelessShape(node) {
  if (node.levels.some((level) => level.k)) return false;
  const roles = node.uses.flat().map((use) => use.role);
  return roles.length > 0 && roles.every((role) => role === 'shape' || role === 'empty');
}

/** The counts of `build:dict`: reviewed, stale, flagged and unreviewed nodes. */
function reviewCounts(nodes, record = {}) {
  const counts = { reviewed: 0, stale: 0, flagged: 0, unreviewed: 0 };
  for (const node of nodes) counts[statusOf(node, record)]++;
  return counts;
}

/** The number of words of a story. A Chinese character with no space counts as one. */
const storyWords = (story) => story.trim().split(/\s+/u).filter(Boolean).length;

module.exports = {
  BATCH_SIZE,
  STORY_WORDS,
  VERDICTS,
  evidenceOf,
  isTypelessShape,
  levelOf,
  nodeHash,
  nodesOf,
  recordVerdicts,
  reviewCounts,
  reviewQueue,
  statusOf,
  storyWords,
  unmappedNodes,
  unmappedShapes,
};
