/**
 * The backfill of the legacy userWords documents (#664). The app ran it on
 * each load of the words until #664, and read the whole collection each time
 * to find nothing to change. backfill-user-words.js now runs it once for
 * every user.
 *
 * A document gets two fields that the old app did not write:
 *   - `listIds`, from its single `listId`, or General when it has neither.
 *     The `listId` field goes.
 *   - `directions`, the per-direction scheduling map (ADR 0002). Each missing
 *     direction takes the top-level bank and due date; the directions that the
 *     document holds stay.
 *
 * The rule is idempotent: a complete document gives no update.
 */

const DIRECTIONS = ["MC", "MP", "PM", "PC", "CM"];
const DEFAULT_LIST_ID = "default";

/**
 * The update of one document, or null when it needs none.
 *
 * @param {object} data The document data.
 * @param {{ deleteField: unknown, now: unknown }} values The Firestore values
 *   for a deleted field and for the time now, from the SDK that writes.
 */
function planWordBackfill(data, { deleteField, now }) {
  const update = {};

  if (!data.listIds?.length || data.listId !== undefined) {
    update.listIds = data.listIds?.length
      ? data.listIds
      : [data.listId || DEFAULT_LIST_ID];
    update.listId = deleteField;
  }

  const existing = data.directions;
  if (!existing || !DIRECTIONS.every((direction) => existing[direction])) {
    const derived = {};
    for (const direction of DIRECTIONS) {
      derived[direction] = {
        bank: data.bank ?? 1,
        dueDate: data.dueDate ?? now,
      };
    }
    update.directions = { ...derived, ...(existing ?? {}) };
  }

  return Object.keys(update).length > 0 ? update : null;
}

module.exports = { planWordBackfill, DIRECTIONS };
