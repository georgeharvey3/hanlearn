/**
 * Backfill `listIds` and the per-direction scheduling map on the legacy
 * userWords documents of every user (#664). wordBackfill.js holds the rule.
 *
 * The app ran this backfill on each load of the words, and read the whole
 * collection each time. The call leaves the app only after a run against
 * production reports 0 documents to change.
 *
 * Prerequisites:
 *   1. `npm install` in this directory
 *   2. A service account key of the project
 *      (Firebase Console > Project Settings > Service accounts)
 *
 * Usage:
 *   node backfill-user-words.js --key <file> [--write]
 *
 * A dry run, the default, writes nothing: it prints the count of documents to
 * change. With --write it writes them and prints the count it wrote. A second
 * run then reports 0.
 */

const fs = require("fs");
const admin = require("firebase-admin");
const { planWordBackfill } = require("./wordBackfill");

const BATCH_SIZE = 500;

/** The value after a flag, or undefined. */
function argument(flag) {
  const index = process.argv.indexOf(flag);
  return index === -1 ? undefined : process.argv[index + 1];
}

async function main() {
  const keyPath = argument("--key");
  if (!keyPath) {
    console.error("Usage: node backfill-user-words.js --key <file> [--write]");
    process.exit(1);
  }
  const write = process.argv.includes("--write");
  const serviceAccount = JSON.parse(fs.readFileSync(keyPath, "utf8"));

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    projectId: serviceAccount.project_id,
  });
  const db = admin.firestore();
  const values = {
    deleteField: admin.firestore.FieldValue.delete(),
    now: admin.firestore.Timestamp.now(),
  };

  const snapshot = await db.collectionGroup("userWords").get();
  const updates = [];
  for (const doc of snapshot.docs) {
    const update = planWordBackfill(doc.data(), values);
    if (update) updates.push({ ref: doc.ref, update });
  }

  const users = new Set(updates.map(({ ref }) => ref.parent.parent?.id));
  console.log(
    `Project: ${serviceAccount.project_id}${write ? "" : " (dry run)"}`,
  );
  console.log(
    `Documents: ${snapshot.size}. To change: ${updates.length}, of ${users.size} users.`,
  );
  if (!write) return;

  for (let i = 0; i < updates.length; i += BATCH_SIZE) {
    const batch = db.batch();
    for (const { ref, update } of updates.slice(i, i + BATCH_SIZE)) {
      batch.update(ref, update);
    }
    await batch.commit();
  }
  console.log(`Wrote ${updates.length} documents.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
