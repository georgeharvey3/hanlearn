/**
 * The check of the stories of meaning tree batches 7-9 (#698). Those batches
 * did not open the pictures, and their template stories took the meaning word
 * from earlier stories, not from the Wiktionary line of the node.
 *
 * Runs the build of the component breakdowns in memory, like
 * review-meanings.js, and lists the accepted nodes of one review date:
 *
 * - strokes: the nodes whose AnimCJK split and Make Me a Hanzi split disagree
 * - meaning: the template stories whose meaning word is not in the gloss of
 *   a semantic part of the Wiktionary line, or whose line glosses no part
 *
 * It also names the nodes that show parts but have no pair of splits, which
 * the stroke check cannot see.
 *
 * A node leaves the list when components/story-checks.json records its
 * verdict: `corrected` (a committed file changed), `kept` (with a reason) or
 * `flagged` (an entry of breakdown-issues.md). The check is done when the list
 * is empty. The rules are pure, in storyCheck.js.
 *
 * Usage:
 *   node check-stories.js --date 2026-12-18 [--all]
 *       print the counts and the pending nodes, and write their evidence
 *       (--all: every listed node, with its record)
 *
 * Output (git ignores components/scratch/):
 *   components/scratch/story-check.md   the evidence of each pending node
 */

const fs = require('fs');
const path = require('path');
const { readCleanCedict, resolveHsk, breakdownInputs, COMPONENTS_DIR, REVIEWS_PATH } = require('./build-dictionary');
const { breakdownContext, buildBreakdowns } = require('./componentBreakdown');
const { meaningCheck, splitConflicts } = require('./storyCheck');

const CHECKS_PATH = path.join(COMPONENTS_DIR, 'story-checks.json');
const OUTPUT_PATH = path.join(COMPONENTS_DIR, 'scratch', 'story-check.md');
const ANIMCJK_SETS = ['hans', 'hant', 'ja', 'ko'];
const VERDICTS = ['corrected', 'kept', 'flagged'];

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

function argument(flag) {
  const index = process.argv.indexOf(flag);
  return index === -1 ? undefined : process.argv[index + 1];
}

/** The named parts and the groups of a definition, at every depth, with the strokes of `map`. */
function partsOf(definition, map) {
  const out = [];
  const walk = (parts) => {
    for (const part of parts ?? []) {
      if (part.c || part.s.length > 1) out.push({ c: part.c, s: part.s.map((i) => map[i]) });
      walk(part.parts);
    }
  };
  walk(definition.parts);
  return out;
}

/**
 * The AnimCJK split and the Make Me a Hanzi split of a character, in the
 * stroke order of Hanzi Writer, or null when one of the two is missing. The
 * AnimCJK set is the first that draws the strokes of Hanzi Writer, as the
 * build takes it.
 */
function splitsOf(context, char, count) {
  const definitions = context.definitions.get(char) ?? [];
  const identity = [...Array(count).keys()];
  const mmah = definitions.find((d) => d.source === 'makemeahanzi' && d.strokes === count && d.parts);
  if (!mmah) return null;
  for (const set of ANIMCJK_SETS) {
    const animcjk = definitions.find((d) => d.source === set && d.strokes === count && d.parts);
    const order = context.order[set]?.[char];
    if (!animcjk || order === null) continue;
    return { set, animcjk: partsOf(animcjk, order ?? identity), mmah: partsOf(mmah, identity), texts: [animcjk.text, mmah.text] };
  }
  return null;
}

function main() {
  const date = argument('--date');
  if (!date) throw new Error('Give the review date of the batches: --date 2026-12-18');
  const { words } = readCleanCedict();
  const { catalogue } = resolveHsk(words);
  const inputs = breakdownInputs(words, catalogue, { open: true });
  const result = buildBreakdowns(inputs);
  const context = breakdownContext(inputs);
  const record = readJson(REVIEWS_PATH).reviews;
  const checks = readJson(CHECKS_PATH);
  const nodes = result.nodes.filter((n) => record[n.c]?.date === date && record[n.c].verdict !== 'flagged');

  const listed = { strokes: [], meaning: [] };
  let compared = 0;
  // The nodes that show parts but have no pair of splits: the check cannot see them.
  const unpaired = [];
  for (const node of nodes) {
    const count = inputs.strokeCounts[node.c];
    const splits = count === undefined ? null : splitsOf(context, node.c, count);
    if (splits) {
      compared++;
      const conflicts = splitConflicts(splits.animcjk, splits.mmah);
      if (conflicts.length) listed.strokes.push({ c: node.c, conflicts, texts: [`${splits.set} ${splits.texts[0]}`, `makemeahanzi ${splits.texts[1]}`] });
    }
    else if (node.levels.some((l) => l.p.length)) unpaired.push(node.c);
    const line = inputs.glyphs[node.c]?.text ?? null;
    for (const story of new Set(node.levels.map((l) => l.t).filter(Boolean))) {
      const found = meaningCheck(story, line);
      if (!found) continue;
      const labels = [...new Set(node.levels.flatMap((l) => l.p.filter((p) => p.c === found.part).map((p) => p.l)))];
      const mm = inputs.entries.get(node.c)?.etymology ?? null;
      listed.meaning.push({ c: node.c, story, ...found, labels, line, mm });
      break;
    }
  }

  const problems = [];
  for (const check of Object.keys(listed)) {
    for (const [c, entry] of Object.entries(checks[check] ?? {})) {
      if (!VERDICTS.includes(entry.verdict)) problems.push(`${check} ${c}: the verdict must be ${VERDICTS.join(', ')}`);
      if (!entry.reason) problems.push(`${check} ${c}: a verdict needs a reason`);
    }
  }
  if (problems.length) throw new Error(`story-checks.json has ${problems.length} problems:\n  ${problems.join('\n  ')}`);

  console.log(`${nodes.length} accepted nodes of ${date}. ${compared} have an AnimCJK and a Make Me a Hanzi split.`);
  console.log(`${unpaired.length} nodes show parts and have no pair of splits: ${unpaired.join(' ')}`);
  const sections = [];
  for (const [check, rows] of Object.entries(listed)) {
    const pending = rows.filter((r) => !checks[check]?.[r.c]);
    const counts = VERDICTS.map((v) => `${rows.filter((r) => checks[check]?.[r.c]?.verdict === v).length} ${v}`).join(', ');
    console.log(`${check}: ${rows.length} listed, ${counts}, ${pending.length} pending.`);
    const shown = process.argv.includes('--all') ? rows : pending;
    sections.push(`## ${check} (${shown.length})\n`);
    for (const r of shown) {
      const done = checks[check]?.[r.c];
      const head = `### ${r.c}${done ? ` — ${done.verdict}: ${done.reason}` : ''}`;
      if (check === 'strokes') sections.push(`${head}\n\n- ${r.texts.join('\n- ')}\n- ${r.conflicts.join('\n- ')}\n`);
      else {
        sections.push(
          `${head}\n\n- story: ${r.story}\n- ${r.kind}: ${r.glosses.join('; ') || '—'} · label of ${r.part}: ${r.labels.join(', ') || '—'}\n` +
            `- Make Me a Hanzi: ${r.mm ? JSON.stringify(r.mm) : '—'}\n- Wiktionary: ${(r.line ?? '—').split('\n')[0]}\n`,
        );
      }
    }
  }
  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, `# Story check of ${date}\n\n${sections.join('\n')}`);
  console.log(`Wrote: ${OUTPUT_PATH}`);
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
