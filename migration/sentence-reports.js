/**
 * The triage of the learners' sentence reports. See sentences/REPORTS.md.
 *
 * A learner reports a bad example sentence, or one option of the Comprehend
 * tab, from the app (#469, #601). This script reads the reports of all
 * learners, leaves out the ones that sentences/handled-reports.json records,
 * and writes the rest in a batch for a Claude Code session. A word that loses
 * a sentence gets a new one before the triage is done.
 *
 * Prerequisites:
 *   1. `npm install` in this directory
 *   2. A service account key saved as `service-account.json` in this directory
 *      (Firebase Console > Project Settings > Service accounts), or a file of
 *      report documents for --from
 *
 * Usage:
 *   node sentence-reports.js [--key <file>]   write the open reports to the batch
 *   node sentence-reports.js --from <file>    the same, from a JSON array of report documents
 *   node sentence-reports.js --done           apply the finished batch, and write the
 *                                             words that it left short
 *   node sentence-reports.js --check          fail while a word that a triage left
 *                                             short is still short
 *
 * Output (git ignores sentences/scratch/):
 *   sentences/scratch/report-batch.json    the open reports, one on each line
 *   sentences/scratch/refill.json          the words that need a new sentence, in the
 *                                          format of gaps.json (sentences/GENERATE.md)
 */

const fs = require('fs');
const path = require('path');
const {
  readCleanCedict,
  resolveHsk,
  sentenceInputs,
  BLOCKED_PATH,
  BLOCKED_DISTRACTORS_PATH,
  GENERATED_PATH,
} = require('./build-dictionary');
const { buildExampleSentences, glossOf, sentenceId, toneMarks, SENTENCE_TARGET } = require('./exampleSentences');
const { formatBlocked } = require('./sentenceCheck');
const { formatGenerated } = require('./sentence-accept');
const {
  applyTriage,
  formatBlockedDistractors,
  formatHandled,
  openReports,
  refillWords,
  reportRows,
} = require('./sentenceReports');

const SENTENCES = path.join(__dirname, 'sentences');
const SCRATCH = path.join(SENTENCES, 'scratch');
const BATCH_PATH = path.join(SCRATCH, 'report-batch.json');
const REFILL_PATH = path.join(SCRATCH, 'refill.json');
const HANDLED_PATH = path.join(SENTENCES, 'handled-reports.json');

/** The value after a flag, or undefined. */
function argument(flag) {
  const index = process.argv.indexOf(flag);
  return index === -1 ? undefined : process.argv[index + 1];
}

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const writeLines = (file, items) =>
  fs.writeFileSync(file, '[\n' + items.map((item) => JSON.stringify(item)).join(',\n') + '\n]\n');

/** The sentence build in memory, with the files on disk now. */
function build() {
  const { words } = readCleanCedict();
  const { catalogue, ranks } = resolveHsk(words);
  const { inputs, generatedFile } = sentenceInputs(words, catalogue, ranks);
  return { inputs, generatedFile, result: buildExampleSentences(inputs) };
}

/** The number of sentences of each HSK word, and the words of each sentence id. */
function shipped(result) {
  const counts = {};
  const wordsOf = new Map();
  for (const file of Object.values(result.files)) {
    for (const [word, sentences] of Object.entries(file)) {
      counts[word] = sentences.length;
      for (const sentence of sentences) {
        if (!wordsOf.has(sentence.id)) wordsOf.set(sentence.id, []);
        wordsOf.get(sentence.id).push(word);
      }
    }
  }
  return { counts, wordsOf };
}

/** The reports of all learners, from Firestore or from a file. Reads only. */
async function readReports() {
  const from = argument('--from');
  if (from !== undefined) return readJson(from);
  const admin = require('firebase-admin');
  const key = argument('--key') ?? path.join(__dirname, 'service-account.json');
  const app = admin.initializeApp({ credential: admin.credential.cert(readJson(key)) });
  const snapshot = await app.firestore().collectionGroup('sentenceReports').get();
  await app.delete();
  return snapshot.docs.map((doc) => doc.data());
}

async function writeBatch() {
  if (fs.existsSync(BATCH_PATH)) {
    throw new Error(`A batch is not applied yet. Run --done, or delete ${BATCH_PATH}.`);
  }
  const rows = reportRows(await readReports());
  const open = openReports(rows, readJson(HANDLED_PATH).reports);
  console.log(`${rows.length} reported sentences and options: ${open.length} open.`);
  if (open.length === 0) return;

  const { inputs, result } = build();
  const sourceOf = new Map();
  for (const record of inputs.tatoeba) sourceOf.set(sentenceId(record.simp), { source: 'tatoeba', record });
  for (const record of inputs.generated) sourceOf.set(record.sourceId, { source: 'generated', record });
  const { wordsOf } = shipped(result);

  const batch = open.map((row) => {
    const found = sourceOf.get(row.sentenceId);
    return {
      sentenceId: row.sentenceId,
      distractorId: row.distractorId || undefined,
      word: row.word,
      stages: row.stages,
      reports: row.reports,
      lastReported: row.lastReported,
      source: found?.source ?? 'unknown',
      built: wordsOf.has(row.sentenceId),
      words: wordsOf.get(row.sentenceId) ?? [],
      simp: found?.record.simp ?? row.sentence,
      english: found?.record.english ?? row.english,
      option: row.distractorId ? row.english : undefined,
    };
  });
  fs.mkdirSync(SCRATCH, { recursive: true });
  writeLines(BATCH_PATH, batch);
  console.log(`Wrote ${batch.length} reports to: ${BATCH_PATH}`);
}

function applyFinishedBatch() {
  if (!fs.existsSync(BATCH_PATH)) throw new Error(`No batch to apply: ${BATCH_PATH}`);
  const batch = readJson(BATCH_PATH);
  const before = build();
  const generatedFile = before.generatedFile;
  const applied = applyTriage({
    handled: readJson(HANDLED_PATH).reports,
    blocked: readJson(BLOCKED_PATH).entries,
    generated: generatedFile.records,
    blockedDistractors: readJson(BLOCKED_DISTRACTORS_PATH).entries,
    batch,
    now: new Date().toISOString(),
  });
  if (applied.problems.length > 0) {
    throw new Error(`The batch has ${applied.problems.length} problems:\n  ${applied.problems.join('\n  ')}`);
  }

  fs.writeFileSync(BLOCKED_PATH, formatBlocked(applied.blocked));
  fs.writeFileSync(BLOCKED_DISTRACTORS_PATH, formatBlockedDistractors(applied.blockedDistractors));

  // A word that loses a sentence gets 3 new rounds of the accept script, even
  // when an earlier session left it unfilled.
  const rounds = { ...(generatedFile.rounds ?? {}) };
  fs.writeFileSync(GENERATED_PATH, formatGenerated(applied.generated, rounds));
  const lost = refillWords(shipped(before.result).counts, shipped(build().result).counts, SENTENCE_TARGET);
  for (const word of lost) delete rounds[word];
  fs.writeFileSync(GENERATED_PATH, formatGenerated(applied.generated, rounds));
  const after = build();

  fs.writeFileSync(HANDLED_PATH, formatHandled(applied.handled));
  fs.rmSync(BATCH_PATH);
  writeRefill(after, lost);

  const counts = {};
  for (const line of batch) counts[line.action ?? 'keep'] = (counts[line.action ?? 'keep'] ?? 0) + 1;
  console.log(`Handled ${batch.length} reports: ${Object.entries(counts).map(([a, n]) => `${a} ${n}`).join(', ')}.`);
  if ((counts.option ?? 0) > 0) {
    console.log('An option was blocked: run node migration/write-distractors.js before npm run build:dict.');
  }
}

/** Write the refill file: the gaps of the build for the words that lost a sentence. */
function writeRefill({ inputs, result }, words) {
  if (words.length === 0) {
    if (fs.existsSync(REFILL_PATH)) fs.rmSync(REFILL_PATH);
    console.log('No word lost a sentence below the target.');
    return;
  }
  const entryOf = new Map();
  for (const word of [...inputs.hsk].sort((a, b) => a.level - b.level)) {
    if (!entryOf.has(word.simp)) entryOf.set(word.simp, word.entry);
  }
  const wanted = new Set(words);
  const refill = result.gaps
    .filter((gap) => wanted.has(gap.word))
    .map((gap) => {
      const entry = entryOf.get(gap.word);
      const file = result.files[gap.word.codePointAt(0).toString(16)];
      return {
        ...gap,
        pinyin: toneMarks(entry.pinyin),
        gloss: glossOf(entry),
        has: ((file && file[gap.word]) ?? []).map((sentence) => sentence.simp),
        priority: 1,
      };
    });
  writeLines(REFILL_PATH, refill);
  console.log(`${refill.length} words need new sentences: ${refill.map((gap) => gap.word).join(', ')}`);
  console.log(`Wrote: ${REFILL_PATH}`);
}

/** Fail while a word of the refill file is short and not unfilled after 3 rounds. */
function check() {
  if (!fs.existsSync(REFILL_PATH)) {
    console.log('No refill is open.');
    return;
  }
  const { result } = build();
  const gaps = new Map(result.gaps.map((gap) => [gap.word, gap]));
  const short = readJson(REFILL_PATH).filter((gap) => gaps.has(gap.word));
  if (short.length > 0) {
    throw new Error(
      `These words are still short. Write sentences for them with sentences/GENERATE.md:\n  ` +
        short.map((gap) => `${gap.word} needs ${gaps.get(gap.word).needed}`).join('\n  '),
    );
  }
  fs.rmSync(REFILL_PATH);
  console.log('Every word that lost a sentence is full again, or unfilled after 3 rounds.');
}

async function main() {
  if (process.argv.includes('--done')) applyFinishedBatch();
  else if (process.argv.includes('--check')) check();
  else await writeBatch();
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
