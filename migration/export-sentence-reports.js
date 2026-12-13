/**
 * Export the reports of example sentences of all learners to a CSV file, one
 * row per sentence, the most reported first. See issue #469.
 *
 * A learner reports a sentence from the sentence stages. The report goes to
 * `users/{userId}/sentenceReports/{sentenceId}`. A learner can also report one
 * option of the Comprehend tab, with the stage `option` (#601), under
 * `users/{userId}/sentenceReports/{sentenceId}-{distractorId}`.
 *
 * To fix the reports, run sentence-reports.js instead: see
 * sentences/REPORTS.md. This script gives all the reports, handled or not.
 *
 * Prerequisites:
 *   1. `npm install` in this directory
 *   2. A service account key saved as `service-account.json` in this directory
 *      (Firebase Console > Project Settings > Service accounts)
 *
 * Usage:
 *   node export-sentence-reports.js [--out <file>]
 *
 * The default output is `sentence-reports.csv` in this directory. It holds no
 * user ids, only a count of the learners who reported each sentence.
 */

const fs = require("fs");
const path = require("path");
const admin = require("firebase-admin");
const { reportRows } = require("./sentenceReports");

const COLUMNS = [
  "sentenceId",
  "distractorId",
  "word",
  "sentence",
  "english",
  "stages",
  "reports",
  "lastReported",
];

/** One CSV field: quoted when it holds a comma, a quote or a line break. */
const field = (value) => {
  const text = value === undefined || value === null ? "" : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const toCsv = (rows) =>
  `${[COLUMNS.join(","), ...rows.map((row) => COLUMNS.map((c) => field(row[c])).join(","))].join("\n")}\n`;

/** The value after a flag, or undefined. */
function argument(flag) {
  const index = process.argv.indexOf(flag);
  return index === -1 ? undefined : process.argv[index + 1];
}

async function main() {
  const out = argument("--out") ?? path.join(__dirname, "sentence-reports.csv");

  const serviceAccount = JSON.parse(
    fs.readFileSync(path.join(__dirname, "service-account.json"), "utf8"),
  );
  admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });

  const snapshot = await admin
    .firestore()
    .collectionGroup("sentenceReports")
    .get();
  const rows = reportRows(snapshot.docs.map((doc) => doc.data()));

  fs.writeFileSync(out, toCsv(rows));
  console.log(
    `Wrote ${rows.length} sentences from ${snapshot.size} reports to ${out}`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
