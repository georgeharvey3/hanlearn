/**
 * The pure rules of the triage of the learners' sentence reports. A learner
 * reports a bad example sentence, or one option of the Comprehend tab, from
 * the app (#469, #601). sentence-reports.js writes the open reports in a
 * batch, a Claude Code session gives each one an action, and the finished
 * batch goes into the block lists and sentences/handled-reports.json. A word
 * that loses a sentence gets a new one before the triage is done. See
 * sentences/REPORTS.md.
 */

const { creditKey } = require('./exampleSentences');

/**
 * The actions of a finished line:
 * - sentence: the sentence is bad for every word. A Tatoeba sentence goes into
 *   blocked.json, and a generated one leaves generated.json.
 * - credit: the sentence is bad for the reported word only (Tatoeba only).
 * - option: the option is a true reading of the sentence, or a bad option.
 *   The pair goes into blocked-distractors.json.
 * - gloss: the session fixed sentences/gloss-overrides.json itself.
 * - keep: the report finds no fault.
 */
const ACTIONS = ['sentence', 'credit', 'option', 'gloss', 'keep'];

const compareText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** The key of one report row: the sentence id, and the distractor id of an option. */
const reportKey = (row) => (row.distractorId ? `${row.sentenceId}-${row.distractorId}` : row.sentenceId);

/** The time of a report as an ISO string: a Firestore Timestamp, a string, or nothing. */
function timeOf(value) {
  if (value === undefined || value === null) return '';
  if (typeof value === 'string') return value;
  if (typeof value.toDate === 'function') return value.toDate().toISOString();
  return '';
}

/**
 * One row per sentence, and one per reported option: the reports of all
 * learners, the most reported first. Holds no user id.
 */
function reportRows(reports) {
  const byKey = new Map();
  for (const report of reports) {
    const key = reportKey(report);
    const row = byKey.get(key) ?? {
      sentenceId: report.sentenceId,
      distractorId: report.distractorId ?? '',
      word: report.word,
      sentence: report.sentence,
      english: report.english,
      stages: new Set(),
      reports: 0,
      lastReported: '',
    };
    row.reports += 1;
    row.stages.add(report.stage);
    const at = timeOf(report.reportedAt);
    if (at > row.lastReported) row.lastReported = at;
    byKey.set(key, row);
  }
  return [...byKey.values()]
    .sort(
      (a, b) =>
        b.reports - a.reports ||
        compareText(a.sentenceId, b.sentenceId) ||
        compareText(a.distractorId, b.distractorId),
    )
    .map((row) => ({ ...row, stages: [...row.stages].sort().join(' ') }));
}

/**
 * The rows that no triage handled, and the rows reported again after their
 * triage. `handled` is { [key]: { action, reason, at } }, from
 * sentences/handled-reports.json.
 */
function openReports(rows, handled) {
  return rows.filter((row) => {
    const done = handled[reportKey(row)];
    return done === undefined || row.lastReported > done.at;
  });
}

/**
 * Apply a finished batch. Each line needs an action of ACTIONS and a reason.
 * A line of a sentence that the build no longer ships may leave out both: it
 * is kept, with the reason that the sentence is gone.
 *
 * `generated` is the records of generated.json. Returns
 * { handled, blocked, generated, blockedDistractors, problems }. The caller
 * writes nothing when problems is not empty.
 */
function applyTriage({ handled, blocked, generated, blockedDistractors, batch, now }) {
  const problems = [];
  const nextHandled = { ...handled };
  const nextBlocked = [...blocked];
  const blockKeys = new Set(nextBlocked.map((entry) => creditKey(entry.id, entry.word ?? '')));
  const nextPairs = [...blockedDistractors];
  const pairKeys = new Set(nextPairs.map((entry) => `${entry.id}-${entry.distractor}`));
  const removed = new Set();

  for (const line of batch) {
    const key = reportKey(line);
    let { action, reason } = line;
    if (action === undefined && line.built === false) {
      action = 'keep';
      reason = 'The build no longer ships the sentence.';
    }
    if (!ACTIONS.includes(action)) {
      problems.push(`${key}: the action must be one of ${ACTIONS.join(', ')}, not ${JSON.stringify(action)}`);
      continue;
    }
    if (typeof reason !== 'string' || reason.trim() === '') {
      problems.push(`${key}: the action needs a reason`);
      continue;
    }
    reason = reason.trim();
    if (action === 'option' && !line.distractorId) {
      problems.push(`${key}: only the report of an option can block an option`);
      continue;
    }
    if ((action === 'sentence' || action === 'credit') && line.built === false) {
      problems.push(`${key}: the build no longer ships the sentence, so the action is keep`);
      continue;
    }
    if (action === 'credit' && line.source !== 'tatoeba') {
      problems.push(`${key}: blocked.json blocks a Tatoeba credit only. Use the action sentence for a generated one`);
      continue;
    }

    if (action === 'sentence' && line.source === 'generated') {
      removed.add(line.sentenceId);
    } else if (action === 'sentence' || action === 'credit') {
      const entry =
        action === 'credit'
          ? { id: line.sentenceId, word: line.word, reason, simp: line.simp }
          : { id: line.sentenceId, reason, simp: line.simp };
      const entryKey = creditKey(entry.id, entry.word ?? '');
      if (!blockKeys.has(entryKey)) {
        blockKeys.add(entryKey);
        nextBlocked.push(entry);
      }
    } else if (action === 'option') {
      const pair = `${line.sentenceId}-${line.distractorId}`;
      if (!pairKeys.has(pair)) {
        pairKeys.add(pair);
        nextPairs.push({ id: line.sentenceId, distractor: line.distractorId, reason });
      }
    }
    nextHandled[key] = { action, reason, at: now };
  }

  return {
    handled: nextHandled,
    blocked: nextBlocked,
    generated: generated.filter((record) => !removed.has(record.sourceId)),
    blockedDistractors: nextPairs,
    problems,
  };
}

/**
 * The words that a triage left short: fewer sentences than before, and fewer
 * than `target`. `before` and `after` are { [word]: count }.
 */
function refillWords(before, after, target) {
  return Object.keys(before)
    .filter((word) => (after[word] ?? 0) < before[word] && (after[word] ?? 0) < target)
    .sort(compareText);
}

/** The text of sentences/handled-reports.json: one line for each report. */
function formatHandled(handled) {
  const keys = Object.keys(handled).sort(compareText);
  if (keys.length === 0) return '{\n  "reports": {}\n}\n';
  const lines = keys.map((key) => `    ${JSON.stringify(key)}: ${JSON.stringify(handled[key])}`);
  return `{\n  "reports": {\n${lines.join(',\n')}\n  }\n}\n`;
}

/** The text of sentences/blocked-distractors.json: one line for each pair. */
function formatBlockedDistractors(entries) {
  if (entries.length === 0) return '{\n  "entries": []\n}\n';
  const lines = [...entries]
    .sort((a, b) => compareText(a.id, b.id) || compareText(a.distractor, b.distractor))
    .map((entry) => `    ${JSON.stringify(entry)}`);
  return `{\n  "entries": [\n${lines.join(',\n')}\n  ]\n}\n`;
}

module.exports = {
  ACTIONS,
  applyTriage,
  formatBlockedDistractors,
  formatHandled,
  openReports,
  refillWords,
  reportKey,
  reportRows,
};
