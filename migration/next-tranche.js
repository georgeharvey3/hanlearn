#!/usr/bin/env node
/**
 * The next tranche of the breakdowns beyond HSK 3.0 (#685): the next 500
 * characters by SUBTLEX-CH character frequency that have stroke data, have a
 * CC-CEDICT entry and have no breakdown, with their traditional forms.
 *
 * Usage:
 *   node migration/next-tranche.js            print the next tranche
 *   node migration/next-tranche.js --write    add it to components/tranches.json
 *                                             as the open tranche
 *   node migration/next-tranche.js --finish   mark the open tranche finished,
 *                                             so that build:dict writes it. Fails
 *                                             when a character of it has no
 *                                             definition in any source
 *
 * There is at most one open tranche. The review tools (review-meanings.js)
 * read it, and build:dict reads only the finished tranches. Finish a tranche
 * only when its origins are fetched, its stories are written and its nodes
 * are reviewed: see the section "Tranches beyond HSK" of README.md.
 */
const fs = require('fs');
const path = require('path');
const { readCleanCedict, resolveHsk, breakdownInputs, COMPONENTS_DIR, TRANCHES_PATH } = require('./build-dictionary');
const { buildBreakdowns, cedictTradOf, wordCharsOf } = require('./componentBreakdown');
const { nextTranche, subtlexRanking } = require('./breakdownTranches');

const sourceDir = path.join(COMPONENTS_DIR, 'source');
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const file = readJson(TRANCHES_PATH);
const openTranche = file.tranches.find((t) => !t.finished);

const write = () => fs.writeFileSync(TRANCHES_PATH, JSON.stringify(file, null, 2) + '\n');

const { words } = readCleanCedict();
const { catalogue } = resolveHsk(words);

if (process.argv.includes('--finish')) {
  if (!openTranche) throw new Error('No tranche is open.');
  // A character with stroke data but no definition gets no breakdown file,
  // and build:dict only logs it: the tranche is not finished.
  const { missing } = buildBreakdowns(breakdownInputs(words, catalogue, { open: true }));
  const unbuilt = [...openTranche.chars].filter((c) => missing.includes(c));
  if (unbuilt.length) {
    throw new Error('These characters of the tranche have no definition in any source: ' + unbuilt.join(' '));
  }
  openTranche.finished = true;
  write();
  console.log(`Tranche ${file.tranches.indexOf(openTranche) + 1} is finished: ${[...openTranche.chars].length} characters.`);
  process.exit(0);
}
const tranche = nextTranche({
  ranking: subtlexRanking(fs.readFileSync(path.join(sourceDir, 'subtlex-ch-chr.tsv'), 'utf8')),
  // The build draws a breakdown from the Hanzi Writer strokes only: a
  // character that only AnimCJK draws (呪) has none.
  strokeChars: new Set(Object.keys(readJson(path.join(sourceDir, 'stroke-counts.json')).counts)),
  cedictChars: wordCharsOf(words),
  cedictTrad: cedictTradOf(words, { merged: true }),
  covered: new Set(breakdownInputs(words, catalogue, { open: true }).chars),
});

console.log(`Next tranche: ${tranche.heads.length} ranked characters, ${tranche.chars.length} with their traditional forms.`);
console.log(tranche.chars.join(''));

if (process.argv.includes('--write')) {
  if (openTranche) throw new Error(`Tranche ${file.tranches.indexOf(openTranche) + 1} is still open. Finish it first.`);
  if (!tranche.heads.length) throw new Error('The ranking has no character left.');
  file.tranches.push({ heads: tranche.heads.join(''), chars: tranche.chars.join(''), finished: false });
  write();
  console.log(`Added tranche ${file.tranches.length} to ${path.relative(process.cwd(), TRANCHES_PATH)}.`);
}
