/**
 * The manual review pass of the meaning trees (#618). See
 * components/REVIEW.md for the steps and the rubric.
 *
 * Runs the build of the component breakdowns in memory, with the committed
 * files as they are now, and reads the record of the pass
 * (components/reviews.json). It needs no network.
 *
 * Usage:
 *   node review-meanings.js [--limit <n>] [--reports <file.csv>] [--chars <characters>]
 *       print the counts, and write the next batch (500 nodes by default),
 *       with the evidence and one picture of each node
 *   node review-meanings.js --page
 *       write the page of the trees before and after the batch, and record nothing
 *   node review-meanings.js --done
 *       record the verdicts of the batch in reviews.json, and write the page
 *
 * --chars gives a batch of the named nodes only, in any state: for example
 * the flagged nodes of a pattern after its build correction.
 *
 * --reports reads the CSV file of export-part-reports.js. Without it, the
 * script reads migration/part-reports.csv when it exists. The nodes of open
 * part reports come first in the queue.
 *
 * Output (git ignores components/scratch/):
 *   components/scratch/review-batch.json   one entry for each node, with its evidence
 *   components/scratch/pictures/<hex>.svg  one picture for each level of each node
 *   components/scratch/review-before.json  every node as the batch found it
 *   components/scratch/review-page.html    the trees before and after the batch
 */

const fs = require('fs');
const path = require('path');
const { readCleanCedict, resolveHsk, breakdownInputs, COMPONENTS_DIR, REVIEWS_PATH } = require('./build-dictionary');
const { buildBreakdowns, breakdownFileName, textsOf } = require('./componentBreakdown');
const { BATCH_SIZE, evidenceOf, recordVerdicts, reviewQueue } = require('./meaningReview');

const SCRATCH = path.join(COMPONENTS_DIR, 'scratch');
const BATCH_PATH = path.join(SCRATCH, 'review-batch.json');
const PICTURES = path.join(SCRATCH, 'pictures');
const PAGE_PATH = path.join(SCRATCH, 'review-page.html');
/** Every node as the batch found it, so that the page shows each node that the batch changes. */
const BEFORE_PATH = path.join(SCRATCH, 'review-before.json');
const STORIES_PATH = path.join(COMPONENTS_DIR, 'stories.json');
const DEFAULT_REPORTS = path.join(__dirname, 'part-reports.csv');

/** The inks of the parts: a copy of partInk in web-client/src/theme.ts. */
const PART_INK = ['#1c2f6b', '#b8323f', '#2a9d8f', '#e69f00'];
const OTHER_INK = '#d8d2c8';
const UNEXPLAINED_INK = '#222';

/** The number of nodes with the verdict ok that the page shows. */
const SAMPLE_SIZE = 10;

function argument(flag) {
  const index = process.argv.indexOf(flag);
  return index === -1 ? undefined : process.argv[index + 1];
}

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

/** The build in memory: the result of buildBreakdowns and its inputs. */
function build() {
  const { words } = readCleanCedict();
  const { catalogue } = resolveHsk(words);
  const inputs = breakdownInputs(words, catalogue, { open: true });
  return { inputs, result: buildBreakdowns(inputs) };
}

/** The rows of a CSV file, as objects by the header. */
function readCsv(file) {
  const text = fs.readFileSync(file, 'utf8');
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') (field += '"'), i++;
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') row.push(field), (field = '');
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field), rows.push(row), (row = []), (field = '');
    } else field += ch;
  }
  if (field || row.length) row.push(field), rows.push(row);
  const [header, ...body] = rows.filter((r) => r.some(Boolean));
  return body.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ''])));
}

/** The part reports of the CSV file, or none. */
function readReports() {
  const file = argument('--reports') ?? (fs.existsSync(DEFAULT_REPORTS) ? DEFAULT_REPORTS : null);
  if (!file) return [];
  return readCsv(file).map((r) => ({
    char: r.char,
    parent: r.parent,
    part: r.part || null,
    reason: r.reason || undefined,
    reportedAt: r.reportedAt,
  }));
}

/**
 * One picture of one level: the strokes of its HSK character, the strokes of
 * each part in the ink of its place, the other strokes of the node in black,
 * and the strokes outside the node pale. It reads the committed medians.
 */
function pictureOf(drawn, medians) {
  const strokes = medians[drawn.top] ?? [];
  const inNode = new Set(drawn.s ?? strokes.map((_, i) => i));
  const ink = new Map();
  drawn.p.forEach((part, i) => part.s.forEach((s) => ink.set(s, PART_INK[i % PART_INK.length])));
  // The picture zooms to the strokes of the node: a square around them.
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  const lines = strokes.map((median, i) => {
    const points = [];
    for (let k = 0; k < median.length; k += 2) {
      const [x, y] = [median[k], 900 - median[k + 1]];
      points.push(`${x},${y}`);
      if (inNode.has(i)) {
        box[0] = Math.min(box[0], x);
        box[1] = Math.min(box[1], y);
        box[2] = Math.max(box[2], x);
        box[3] = Math.max(box[3], y);
      }
    }
    const color = !inNode.has(i) ? OTHER_INK : ink.get(i) ?? UNEXPLAINED_INK;
    return `<polyline points="${points.join(' ')}" stroke="${color}"/>`;
  });
  const size = Math.max(box[2] - box[0], box[3] - box[1], 200) + 160;
  const x0 = Math.round((box[0] + box[2] - size) / 2);
  const y0 = Math.round((box[1] + box[3] - size) / 2);
  const view = Number.isFinite(x0) ? `${x0} ${y0} ${Math.round(size)} ${Math.round(size)}` : '0 0 1024 1024';
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" width="160" height="160" overflow="hidden">` +
    '<g fill="none" stroke-width="56" stroke-linecap="round" stroke-linejoin="round">' +
    lines.join('') +
    '</g></svg>'
  );
}

/** Where one level appears: "As the sound part of 仁 and 2 more trees". */
function whereOf(uses = []) {
  return uses
    .map(({ role, trees, example }) => {
      const more = trees > 1 ? ` and ${trees - 1} more ${trees === 2 ? 'tree' : 'trees'}` : '';
      return role === null ? `In its own tree (${example})` : `As the ${role} part of ${example}${more}`;
    })
    .join('; ');
}

/** The type and the story of a level. */
const originLine = (level) => `${level.k ?? 'no type'} · ${level.t ? `story: ${level.t}` : 'no story'}`;

/**
 * The text of one row of the page: where the level appears, then its label,
 * pinyin and parts. `shared` leaves out the type and the story, which the
 * head of the node then gives once.
 */
function describe(level, uses, shared) {
  const label = [level.l ? `label "${level.l}"` : 'no label', level.y ? `pinyin ${level.y}` : 'no pinyin'];
  const parts = level.p.map((p) => `part ${p.c ?? '·'} (${p.r ?? 'no role'})${p.l ? ` "${p.l}"` : ''}${p.y ? ` ${p.y}` : ''}`);
  return [whereOf(uses), ...(shared ? [] : [originLine(level)]), label.join(' · '), ...parts];
}

function writeBatch() {
  const { inputs, result } = build();
  const record = readJson(REVIEWS_PATH).reviews;
  const { reviewed, stale, flagged, unreviewed } = result.reviews;
  console.log(
    `${result.nodes.length} nodes: ${reviewed} reviewed, ${stale} stale, ${unreviewed + flagged} unreviewed (${flagged} flagged).`,
  );
  if (fs.existsSync(BATCH_PATH)) {
    throw new Error(`A batch is not recorded yet. Run --done, or delete ${BATCH_PATH}.`);
  }
  const reports = readReports();
  const limit = Number(argument('--limit') ?? BATCH_SIZE);
  const chars = argument('--chars');
  const batch = chars
    ? [...new Set(Array.from(chars))].map((c) => {
        const node = result.nodes.find((n) => n.c === c);
        if (!node) throw new Error(`No meaning tree holds the node ${c}.`);
        return node;
      })
    : reviewQueue(result.nodes, { record, reports, gaps: result.gaps, limit });
  if (batch.length === 0) return console.log('The queue is empty.');
  fs.rmSync(PICTURES, { recursive: true, force: true });
  fs.mkdirSync(PICTURES, { recursive: true });
  const sources = { glyphs: inputs.glyphs, entries: inputs.entries, animcjk: inputs.animcjk, gaps: result.gaps, reports, record };
  const entries = batch.map((node) => {
    const pictures = node.drawn.map((drawn, i) => {
      const file = `${breakdownFileName(node.c)}-${i}.svg`;
      fs.writeFileSync(path.join(PICTURES, file), pictureOf(drawn, inputs.medians));
      return `pictures/${file}`;
    });
    return { verdict: null, ...evidenceOf(node, sources), drawn: node.drawn, uses: node.uses, hash: node.hash, pictures };
  });
  const before = Object.fromEntries(result.nodes.map((n) => [n.c, { hash: n.hash, reach: n.reach, levels: n.levels, drawn: n.drawn, uses: n.uses }]));
  fs.writeFileSync(BEFORE_PATH, JSON.stringify(before));
  fs.writeFileSync(BATCH_PATH, '[\n' + entries.map((e) => JSON.stringify(e)).join(',\n') + '\n]\n');
  console.log(`Wrote ${entries.length} nodes to: ${BATCH_PATH}`);
  console.log(`Wrote the pictures to: ${PICTURES}`);
}

/**
 * The page of the trees before and after the batch: every node whose level
 * changed, in the batch or outside it (a label of `inOrigin` changes the
 * parent), and SAMPLE_SIZE random nodes of the batch with the verdict ok.
 */
function writePage(batch, nodes, medians) {
  const now = new Map(nodes.map((n) => [n.c, n]));
  const verdicts = new Map(batch.map((e) => [e.c, e.verdict]));
  const before = fs.existsSync(BEFORE_PATH) ? readJson(BEFORE_PATH) : Object.fromEntries(batch.map((e) => [e.c, e]));
  const chars = [...new Set([...Object.keys(before), ...now.keys()])];
  const changed = chars
    .filter((c) => before[c]?.hash !== now.get(c)?.hash)
    .map((c) => ({ c, verdict: verdicts.get(c) ?? 'outside the batch', reach: (before[c] ?? now.get(c)).reach, levels: before[c]?.levels ?? [], drawn: before[c]?.drawn ?? [], uses: before[c]?.uses ?? [] }));
  const ok = batch.filter((e) => e.verdict === 'ok' && now.get(e.c)?.hash === e.hash);
  const sample = [...ok].sort(() => Math.random() - 0.5).slice(0, SAMPLE_SIZE);
  const escape = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  // One row for each way that the node appears. The type and the story show
  // once when every row has the same ones.
  const side = (levels, drawn, uses = []) => {
    const shared = new Set(levels.map(originLine)).size === 1;
    const head = shared ? `<p class="origin">${escape(originLine(levels[0]))}</p>` : '';
    const rows = levels.map((level, i) => {
      const [where, ...rest] = describe(level, uses[i], shared);
      return `<div class="level">${pictureOf(drawn[i], medians)}<div><p class="where">${escape(where)}</p><pre>${escape(rest.join('\n'))}</pre></div></div>`;
    });
    return head + rows.join('');
  };
  const row = (e) => {
    const after = now.get(e.c);
    return (
      `<section><h2>${escape(e.c)} <small>${escape(e.verdict ?? 'no verdict')} · reach ${e.reach}</small></h2>` +
      `<div class="pair"><div><h3>Before</h3>${e.levels.length ? side(e.levels, e.drawn, e.uses) : '<p>No tree held this node.</p>'}</div>` +
      `<div><h3>After</h3>${after ? side(after.levels, after.drawn, after.uses) : '<p>No tree holds this node.</p>'}</div></div></section>`
    );
  };
  const html = `<!doctype html>
<meta charset="utf-8">
<title>Meaning tree review</title>
<style>
  body { font: 14px sans-serif; margin: 16px; max-width: 1100px; }
  section { border-bottom: 1px solid #ccc; padding: 8px 0; }
  h2 { font-size: 28px; margin: 4px 0; } h2 small { font-size: 13px; color: #666; }
  .pair { display: flex; gap: 24px; flex-wrap: wrap; }
  .level { display: flex; gap: 8px; align-items: flex-start; margin-bottom: 8px; }
  pre { margin: 0; white-space: pre-wrap; font: 13px sans-serif; }
  .where { margin: 0 0 4px; font-weight: 600; }
  .origin { margin: 0 0 8px; }
  .pair > div { flex: 1 1 420px; }
</style>
<h1>Meaning tree review: ${batch.length} nodes</h1>
<p>${changed.length} changed nodes. ${sample.length} random nodes with the verdict ok.</p>
<p>A node can look different in different trees: a sound part shows its pinyin, and a parent can give it a
label of its own. Each row is one of these looks, with one tree that shows it. In each picture, the black
strokes are the node, each part has its own ink, and the pale strokes are the rest of that tree.</p>
<h1>Changed</h1>
${changed.map(row).join('\n')}
<h1>Accepted with no change</h1>
${sample.map(row).join('\n')}
`;
  fs.writeFileSync(PAGE_PATH, html);
  console.log(`Wrote the page to: ${PAGE_PATH}`);
}

function readBatch() {
  if (!fs.existsSync(BATCH_PATH)) throw new Error(`No batch: ${BATCH_PATH}`);
  return readJson(BATCH_PATH);
}

/** The text of reviews.json: one line for each node. */
function formatRecord(about, record) {
  const lines = Object.keys(record)
    .sort()
    .map((c) => `    ${JSON.stringify(c)}: ${JSON.stringify(record[c])}`);
  const body = lines.length ? `{\n${lines.join(',\n')}\n  }` : '{}';
  return `{\n  "about": ${JSON.stringify(about)},\n  "reviews": ${body}\n}\n`;
}

function recordBatch() {
  const batch = readBatch();
  const { inputs, result } = build();
  const file = readJson(REVIEWS_PATH);
  const stories = textsOf(readJson(STORIES_PATH).stories, 'story');
  const verdicts = Object.fromEntries(batch.map((e) => [e.c, e.verdict]));
  const { record, problems } = recordVerdicts({
    record: file.reviews,
    nodes: result.nodes,
    verdicts,
    stories,
    date: new Date().toISOString().slice(0, 10),
  });
  if (problems.length) throw new Error(`The batch has ${problems.length} problems:\n  ${problems.join('\n  ')}`);
  writePage(batch, result.nodes, inputs.medians);
  fs.writeFileSync(REVIEWS_PATH, formatRecord(file.about, record));
  fs.rmSync(BATCH_PATH);
  fs.rmSync(BEFORE_PATH, { force: true });
  const count = (v) => batch.filter((e) => e.verdict === v).length;
  console.log(`Recorded ${batch.length} nodes: ${count('ok')} ok, ${count('changed')} changed, ${count('flagged')} flagged.`);
  console.log(`Wrote: ${REVIEWS_PATH}`);
}

try {
  if (process.argv.includes('--done')) recordBatch();
  else if (process.argv.includes('--page')) {
    const { inputs, result } = build();
    writePage(readBatch(), result.nodes, inputs.medians);
  } else writeBatch();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
