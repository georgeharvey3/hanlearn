import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import {
  assertSucceeds,
  assertFails,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  doc,
  setDoc,
  updateDoc,
  increment,
  arrayUnion,
  arrayRemove,
  deleteField,
  deleteDoc,
  getDoc,
  Timestamp,
  writeBatch,
  type Firestore,
} from "firebase/firestore";

import { loadRules, asUser } from "./helpers";
import { QUESTIONS_PER_SESSION_MAX } from "../../web-client/src/utils/sessionSettings";
import { sentenceReportDocument } from "../../web-client/src/utils/reportedSentences";
import {
  PartReport,
  partReportDocument,
  partReportId,
} from "../../web-client/src/utils/partReports";
import {
  AnswerGrade,
  AttemptsGrade,
  SentenceGrade,
  sentenceLogDocument,
  sentencePracticeUpdate,
} from "../../web-client/src/utils/sentencePracticeDocuments";

/**
 * The Firestore rules, exercised against the emulator.
 *
 * These exist because a field the app writes went missing from the rules for a
 * whole release and nothing caught it: `lapses` arrived with ADR 0010 and was
 * never added to the allowed keys, so every reschedule after a failed retrieval
 * was rejected in production. A rule is only as good as the write it is checked
 * against, so each case here writes the shape the app actually writes.
 */

const DIRECTIONS = ["MC", "MP", "PM", "PC", "CM"] as const;

let env: RulesTestEnvironment;
let db: Firestore;
let otherDb: Firestore;

const ref = (d: Firestore, p: string) =>
  doc(d, ...(p.split("/") as [string, ...string[]]));

/** A full directions map, as `finishTest` writes one. */
function directionsMap(extra: Record<string, unknown> = {}) {
  return DIRECTIONS.reduce<Record<string, unknown>>((acc, direction) => {
    acc[direction] = {
      bank: 2,
      dueDate: Timestamp.now(),
      stability: 4.2,
      difficulty: 5.5,
      interval: 3,
      lastReview: Timestamp.now(),
      ...extra,
    };
    return acc;
  }, {});
}

beforeAll(async () => {
  env = await loadRules();
  db = asUser(env, "user-1");
  otherDb = asUser(env, "user-2");
});

afterAll(async () => {
  await env?.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
});

describe("userWords", () => {
  /** A word document in place, written past the rules so a test can update it. */
  async function seedWord(membership: Record<string, unknown> = {}) {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(
        ref(
          ctx.firestore() as unknown as Firestore,
          "users/user-1/userWords/1",
        ),
        {
          wordData: { simp: "好", trad: "好", pinyin: "hǎo", meaning: "good" },
          amendedMeaning: null,
          bank: 3,
          dueDate: Timestamp.now(),
          addedAt: Timestamp.now(),
          ...membership,
        },
      );
    });
  }

  /** A new word, as `addWordToList` creates one. */
  function newWord(listIds: unknown) {
    const dueDate = Timestamp.now();
    return {
      wordId: "1",
      wordData: { simp: "好", trad: "好", pinyin: "hǎo", meaning: "good" },
      amendedMeaning: null,
      bank: 1,
      dueDate,
      directions: DIRECTIONS.reduce<Record<string, unknown>>(
        (acc, direction) => {
          acc[direction] = { bank: 1, dueDate };
          return acc;
        },
        {},
      ),
      addedAt: Timestamp.now(),
      listIds,
    };
  }

  it("accepts a new word in a list", async () => {
    await assertSucceeds(
      setDoc(ref(db, "users/user-1/userWords/1"), newWord(["hsk1"])),
    );
  });

  it("rejects a new word in no list", async () => {
    await assertFails(setDoc(ref(db, "users/user-1/userWords/1"), newWord([])));
  });

  it("rejects a new word whose lists are not a list", async () => {
    await assertFails(
      setDoc(ref(db, "users/user-1/userWords/1"), newWord("hsk1")),
    );
  });

  it("accepts a word put into a second list", async () => {
    await seedWord({ listIds: ["default"] });

    await assertSucceeds(
      updateDoc(ref(db, "users/user-1/userWords/1"), {
        listIds: arrayUnion("hsk1"),
      }),
    );
  });

  it("accepts a word taken out of one of its two lists", async () => {
    await seedWord({ listIds: ["default", "hsk1"] });

    await assertSucceeds(
      updateDoc(ref(db, "users/user-1/userWords/1"), {
        listIds: arrayRemove("hsk1"),
      }),
    );
  });

  it("accepts the lists a word is given", async () => {
    await seedWord({ listIds: ["default"] });

    await assertSucceeds(
      updateDoc(ref(db, "users/user-1/userWords/1"), {
        listIds: ["hsk1", "default"],
      }),
    );
  });

  it("accepts the backfill from listId to listIds", async () => {
    await seedWord({ listId: "hsk1" });

    await assertSucceeds(
      updateDoc(ref(db, "users/user-1/userWords/1"), {
        listIds: ["hsk1"],
        listId: deleteField(),
      }),
    );
  });

  it("rejects a word taken out of its last list", async () => {
    await seedWord({ listIds: ["hsk1"] });

    await assertFails(
      updateDoc(ref(db, "users/user-1/userWords/1"), {
        listIds: arrayRemove("hsk1"),
      }),
    );
  });

  it("rejects lists that are not a list", async () => {
    await seedWord({ listIds: ["default"] });

    await assertFails(
      updateDoc(ref(db, "users/user-1/userWords/1"), { listIds: "hsk1" }),
    );
  });

  it("accepts the directions map a reschedule writes", async () => {
    await seedWord();

    await assertSucceeds(
      updateDoc(ref(db, "users/user-1/userWords/1"), {
        directions: directionsMap(),
        bank: 2,
        dueDate: Timestamp.now(),
      }),
    );
  });

  it("accepts a direction carrying a lapse count", async () => {
    // The regression: ADR 0010 added `lapses` and the rules did not follow, so
    // every reschedule after a failed retrieval was rejected.
    await seedWord();

    await assertSucceeds(
      updateDoc(ref(db, "users/user-1/userWords/1"), {
        directions: directionsMap({ lapses: 2 }),
        bank: 2,
        dueDate: Timestamp.now(),
      }),
    );
  });

  it("accepts a direction carrying a tone error count", async () => {
    await seedWord();

    await assertSucceeds(
      updateDoc(ref(db, "users/user-1/userWords/1"), {
        directions: directionsMap({ toneErrors: 4 }),
        bank: 2,
        dueDate: Timestamp.now(),
      }),
    );
  });

  it("accepts a buried sibling that moved only its due date", async () => {
    // ADR 0016: a pass moves the due date of the directions the session did not
    // ask, and leaves the rest of each record as it was. A sibling that no
    // session has asked since the release holds only a bank and a due date.
    await seedWord();
    const buried = {
      bank: 1,
      dueDate: Timestamp.fromDate(new Date(Date.now() + 3 * 864e5)),
    };

    await assertSucceeds(
      updateDoc(ref(db, "users/user-1/userWords/1"), {
        directions: {
          ...directionsMap(),
          MP: buried,
          PM: buried,
          PC: buried,
          CM: buried,
        },
        bank: 1,
        dueDate: buried.dueDate,
      }),
    );
  });

  it("rejects a negative lapse count", async () => {
    await seedWord();

    await assertFails(
      updateDoc(ref(db, "users/user-1/userWords/1"), {
        directions: directionsMap({ lapses: -1 }),
        bank: 2,
        dueDate: Timestamp.now(),
      }),
    );
  });

  it("rejects a bank outside 1 to 5", async () => {
    await seedWord();

    await assertFails(
      updateDoc(ref(db, "users/user-1/userWords/1"), { bank: 6 }),
    );
  });

  it("rejects a field the app does not write", async () => {
    await seedWord();

    await assertFails(
      updateDoc(ref(db, "users/user-1/userWords/1"), {
        directions: directionsMap({ streak: 3 }),
      }),
    );
  });

  it("rejects a partial directions map", async () => {
    await seedWord();
    const partial = directionsMap();
    delete partial.CM;

    await assertFails(
      updateDoc(ref(db, "users/user-1/userWords/1"), { directions: partial }),
    );
  });

  it("keeps one user out of another user's words", async () => {
    await seedWord();

    await assertFails(
      updateDoc(ref(otherDb, "users/user-1/userWords/1"), { bank: 1 }),
    );
  });
});

describe("reviewStats", () => {
  const path = "users/user-1/reviewStats/2026-09-02";
  const base = () => ({ date: "2026-09-02", updatedAt: Timestamp.now() });

  it("accepts the rollup a session writes", async () => {
    await assertSucceeds(
      setDoc(
        ref(db, path),
        {
          ...base(),
          directions: {
            MC: {
              attempts: increment(3),
              reviews: increment(3),
              reviewPasses: increment(2),
              promoted: increment(1),
              held: increment(2),
            },
            CM: { attempts: increment(1), demoted: increment(1) },
          },
        },
        { merge: true },
      ),
    );
  });

  it("lets a second session of the day merge into the same document", async () => {
    const write = () =>
      setDoc(
        ref(db, path),
        { ...base(), directions: { MC: { attempts: increment(1) } } },
        { merge: true },
      );

    await assertSucceeds(write());
    await assertSucceeds(write());
  });

  it("rejects a document id that disagrees with its date", async () => {
    await assertFails(
      setDoc(
        ref(db, "users/user-1/reviewStats/2026-09-03"),
        { ...base(), directions: {} },
        { merge: true },
      ),
    );
  });

  it("rejects a direction that is not one of the five", async () => {
    await assertFails(
      setDoc(
        ref(db, path),
        { ...base(), directions: { XX: { attempts: increment(1) } } },
        { merge: true },
      ),
    );
  });

  it("rejects a counter the metrics do not read", async () => {
    await assertFails(
      setDoc(
        ref(db, path),
        { ...base(), directions: { MC: { guesses: increment(1) } } },
        { merge: true },
      ),
    );
  });

  it("rejects a negative counter", async () => {
    await assertFails(
      setDoc(
        ref(db, path),
        { ...base(), directions: { MC: { attempts: -1 } } },
        { merge: true },
      ),
    );
  });

  it("rejects an extra top-level field", async () => {
    await assertFails(
      setDoc(
        ref(db, path),
        { ...base(), directions: {}, notes: "x" },
        { merge: true },
      ),
    );
  });

  it("accepts the level snapshot the end of a session writes", async () => {
    const write = () =>
      setDoc(
        ref(db, path),
        { ...base(), levels: { 1: 12, 2: 30, 3: 18, 4: 6, 5: 2 } },
        { merge: true },
      );

    await assertSucceeds(write());
    // A second session of the day replaces the snapshot.
    await assertSucceeds(write());
  });

  it("rejects a level that is not one of the five", async () => {
    await assertFails(
      setDoc(ref(db, path), { ...base(), levels: { 6: 1 } }, { merge: true }),
    );
  });

  it("rejects a negative or fractional level count", async () => {
    await assertFails(
      setDoc(ref(db, path), { ...base(), levels: { 1: -1 } }, { merge: true }),
    );
    await assertFails(
      setDoc(ref(db, path), { ...base(), levels: { 1: 1.5 } }, { merge: true }),
    );
  });

  it("keeps one user out of another user's rollups", async () => {
    await assertFails(
      setDoc(
        ref(otherDb, path),
        { ...base(), directions: {} },
        { merge: true },
      ),
    );
  });
});

describe("sessionSaves", () => {
  const path = "users/user-1/sessionSaves/7f3c2a9e-5b1d-4c8e-9a6f-2d4e8b1c0a57";
  /** The guard document, as `finishTest` writes it in the batch of a session. */
  const guard = () => ({ savedAt: Timestamp.now() });

  it("accepts the guard a session writes", async () => {
    await assertSucceeds(setDoc(ref(db, path), guard()));
  });

  it("refuses a second write of the same guard", async () => {
    await assertSucceeds(setDoc(ref(db, path), guard()));
    await assertFails(setDoc(ref(db, path), guard()));
  });

  it("refuses the whole second commit of a session, so its increments count once", async () => {
    const statsPath = "users/user-1/reviewStats/2026-12-17";
    const commit = () => {
      const batch = writeBatch(db);
      batch.set(
        ref(db, statsPath),
        {
          date: "2026-12-17",
          updatedAt: Timestamp.now(),
          directions: { MC: { attempts: increment(1) } },
        },
        { merge: true },
      );
      batch.set(ref(db, path), guard());
      return batch.commit();
    };

    await assertSucceeds(commit());
    await assertFails(commit());

    const stats = await getDoc(ref(db, statsPath));
    expect(stats.data()?.directions.MC.attempts).toBe(1);
  });

  it("lets the owner read the guard, to tell a lost answer from a failed save", async () => {
    await assertSucceeds(setDoc(ref(db, path), guard()));
    await assertSucceeds(getDoc(ref(db, path)));
    await assertFails(getDoc(ref(otherDb, path)));
  });

  it("refuses another field, a guard without its time, and a delete", async () => {
    await assertFails(setDoc(ref(db, path), { ...guard(), words: 3 }));
    await assertFails(setDoc(ref(db, path), {}));
    await assertFails(setDoc(ref(db, path), { savedAt: "2026-12-17" }));
    await assertSucceeds(setDoc(ref(db, path), guard()));
    await assertFails(deleteDoc(ref(db, path)));
  });

  it("refuses the guard of another user", async () => {
    await assertFails(setDoc(ref(otherDb, path), guard()));
  });
});

describe("reviewLog", () => {
  const path = "users/user-1/reviewLog/session-1";

  /** One entry, as `finishTest` writes it for a typed question with every design field. */
  const entry = (extra: Record<string, unknown> = {}) => ({
    wordId: 101,
    direction: "PC",
    grade: "lapse",
    mode: "input",
    before: {
      stability: 4.2,
      difficulty: 5.5,
      lastReview: Timestamp.now(),
      retrievability: 0.87,
    },
    after: { stability: 2.1, difficulty: 6.3, interval: 2 },
    position: 0,
    toneErrors: 1,
    misses: 2,
    hint: false,
    revealed: false,
    answerMs: 8421,
    answer: "ni3hao4",
    alternatives: ["ni3 hao5"],
    disambiguator: true,
    ...extra,
  });

  /** An entry of a session saved before the review log: no mode, no design fields. */
  const legacyEntry = () => ({
    wordId: 102,
    direction: "MC",
    grade: "pass",
    before: {
      stability: 3,
      difficulty: 3.6,
      lastReview: null,
      retrievability: 0.9,
    },
    after: { stability: 9.4, difficulty: 3.5, interval: 9 },
  });

  const session = (
    reviews: unknown[],
    extra: Record<string, unknown> = {},
  ) => ({
    version: 2,
    date: "2026-10-27",
    reviewedAt: Timestamp.now(),
    scheduler: "fsrs-6-default",
    reviews,
    ...extra,
  });

  it("accepts the document a session writes", async () => {
    await assertSucceeds(setDoc(ref(db, path), session([entry()])));
  });

  // Version 2 records an asked-for hint and the disambiguator apart (#396).
  it("accepts a version 2 entry with a hint and a disambiguator", async () => {
    await assertSucceeds(
      setDoc(
        ref(db, path),
        session([entry({ hint: true, disambiguator: true })]),
      ),
    );
  });

  // Version 3 records the outline and the stroke highlights of a CM entry (#631).
  it("accepts a version 3 handwriting entry with the outline and the stroke highlights", async () => {
    const { answer: _a, alternatives: _c, ...handwriting } = entry({
      mode: "handwriting",
      direction: "CM",
      grade: "fail",
      hint: true,
      outline: true,
      strokeHints: 2,
    });
    await assertSucceeds(
      setDoc(ref(db, path), session([handwriting], { version: 3 })),
    );
  });

  // A stroke-check lapse that the learner counted as known (#475).
  it("accepts a handwriting entry counted as known", async () => {
    const { answer: _a, alternatives: _c, ...handwriting } = entry({
      mode: "handwriting",
      direction: "CM",
      grade: "pass",
      misses: 5,
      overridden: true,
    });
    await assertSucceeds(setDoc(ref(db, path), session([handwriting])));
  });

  // A cached bundle writes version 1 until the version check reloads it.
  it("accepts a version 1 document", async () => {
    await assertSucceeds(
      setDoc(ref(db, path), session([entry()], { version: 1 })),
    );
  });

  it("accepts a direction that was never passed", async () => {
    await assertSucceeds(
      setDoc(
        ref(db, path),
        session([entry({ before: null, grade: "fail", revealed: true })]),
      ),
    );
  });

  it("accepts the entries of a session saved before the release", async () => {
    await assertSucceeds(setDoc(ref(db, path), session([legacyEntry()])));
  });

  it("accepts a flashcard and a handwriting entry, with no misses, answer or alternatives", async () => {
    const {
      misses: _m,
      answer: _a,
      alternatives: _c,
      ...flashcard
    } = entry({ mode: "flashcard", disambiguator: false });
    const {
      answer: _b,
      alternatives: _d,
      ...handwriting
    } = entry({
      mode: "handwriting",
      direction: "CM",
    });
    await assertSucceeds(
      setDoc(ref(db, path), session([flashcard, handwriting])),
    );
  });

  it("accepts a session of the longest length the settings allow", async () => {
    const reviews = Array.from(
      { length: QUESTIONS_PER_SESSION_MAX },
      (_, position) => entry({ wordId: position, position }),
    );
    await assertSucceeds(setDoc(ref(db, path), session(reviews)));
  });

  it("rejects a session with no entries", async () => {
    await assertFails(setDoc(ref(db, path), session([])));
  });

  it("rejects an extra top-level field", async () => {
    await assertFails(
      setDoc(ref(db, path), session([entry()], { notes: "x" })),
    );
  });

  it("rejects a wrong type at the top level", async () => {
    await assertFails(
      setDoc(ref(db, path), session([entry()], { version: 4 })),
    );
    await assertFails(
      setDoc(ref(db, path), session([entry()], { date: 20261027 })),
    );
    await assertFails(
      setDoc(ref(db, path), session([entry()], { reviewedAt: "2026-10-27" })),
    );
    await assertFails(
      setDoc(ref(db, path), session([entry()], { scheduler: 6 })),
    );
    await assertFails(
      setDoc(ref(db, path), session([entry()], { reviews: entry() })),
    );
  });

  it("is write-once: no update and no delete", async () => {
    await assertSucceeds(setDoc(ref(db, path), session([entry()])));

    await assertFails(
      updateDoc(ref(db, path), { scheduler: "fsrs-6-personal" }),
    );
    await assertFails(
      setDoc(ref(db, path), session([entry({ grade: "pass" })])),
    );
    await assertFails(deleteDoc(ref(db, path)));
  });

  it("lets the owner read the log", async () => {
    await assertSucceeds(setDoc(ref(db, path), session([entry()])));
    await assertSucceeds(getDoc(ref(db, path)));
  });

  it("keeps one user out of another user's log", async () => {
    await assertFails(setDoc(ref(otherDb, path), session([entry()])));
    await assertSucceeds(setDoc(ref(db, path), session([entry()])));
    await assertFails(getDoc(ref(otherDb, path)));
  });
});

describe("testCompletions", () => {
  it("accepts the streak document a finished session writes", async () => {
    await assertSucceeds(
      setDoc(
        ref(db, "users/user-1/testCompletions/2026-09-02"),
        { testsCount: increment(1), completedAt: Timestamp.now() },
        { merge: true },
      ),
    );
  });

  it("keeps one user out of another user's streak", async () => {
    await assertFails(
      setDoc(
        ref(otherDb, "users/user-1/testCompletions/2026-09-02"),
        { testsCount: 1, completedAt: Timestamp.now() },
        { merge: true },
      ),
    );
  });
});

describe("sentenceReports", () => {
  const path = "users/user-1/sentenceReports/4abe78e382";
  const report = (extra: Record<string, unknown> = {}) => ({
    ...sentenceReportDocument(
      {
        sentenceId: "4abe78e382",
        word: "你",
        stage: "read",
        sentence: "你會打球嗎？",
        english: "Can you play ball?",
      },
      Timestamp.now(),
    ),
    ...extra,
  });

  it("accepts the report the sentence stages write", async () => {
    await assertSucceeds(setDoc(ref(db, path), report()));
  });

  it("accepts a second report of the same sentence", async () => {
    await assertSucceeds(setDoc(ref(db, path), report()));
    await assertSucceeds(setDoc(ref(db, path), report({ stage: "write" })));
  });

  it("rejects a report whose id is not the id of its document", async () => {
    await assertFails(setDoc(ref(db, path), report({ sentenceId: "other" })));
  });

  it("rejects an unknown stage or an extra field", async () => {
    await assertFails(setDoc(ref(db, path), report({ stage: "test" })));
    await assertFails(setDoc(ref(db, path), report({ note: "bad" })));
  });

  describe("the report of an option (#601)", () => {
    const optionPath = "users/user-1/sentenceReports/4abe78e382-9f00aa11bb";
    const option = (extra: Record<string, unknown> = {}) => ({
      ...sentenceReportDocument(
        {
          sentenceId: "4abe78e382",
          word: "你",
          stage: "option",
          distractorId: "9f00aa11bb",
          sentence: "你會打球嗎？",
          english: "Can you play the piano?",
        },
        Timestamp.now(),
      ),
      ...extra,
    });

    it("accepts the report of an option under the ids of the sentence and the distractor", async () => {
      expect(option()).toMatchObject({ stage: "option", distractorId: "9f00aa11bb" });
      await assertSucceeds(setDoc(ref(db, optionPath), option()));
    });

    it("rejects an option report under another id, or with no distractor", async () => {
      await assertFails(setDoc(ref(db, path), option()));
      await assertFails(
        setDoc(ref(db, "users/user-1/sentenceReports/4abe78e382-other"), option()),
      );
      const { distractorId: _distractorId, ...noDistractor } = option();
      await assertFails(setDoc(ref(db, optionPath), noDistractor));
    });

    it("rejects a sentence report with a distractor", async () => {
      await assertFails(setDoc(ref(db, path), report({ distractorId: "9f00aa11bb" })));
    });
  });

  it("keeps one user out of another user's reports", async () => {
    await assertFails(setDoc(ref(otherDb, path), report()));
    await assertSucceeds(setDoc(ref(db, path), report()));
    await assertFails(getDoc(ref(otherDb, path)));
  });
});

describe("partReports", () => {
  // The 矢 of 疑 inside 礙, as the line of the tapped part reports it.
  const arrow: PartReport = {
    char: "礙",
    parent: "疑",
    part: "矢",
    strokes: [7, 8, 9, 10, 11],
    label: "arrow",
    reason: null,
  };
  const path = (r: PartReport) => `users/user-1/partReports/${partReportId(r)}`;
  const report = (r: PartReport, extra: Record<string, unknown> = {}) => ({
    ...partReportDocument(r, Timestamp.now()),
    ...extra,
  });

  it("accepts the report the line of a part writes", async () => {
    await assertSucceeds(setDoc(ref(db, path(arrow)), report(arrow)));
  });

  it("accepts the report of a piece with no name of its own", async () => {
    const piece: PartReport = {
      char: "疑",
      parent: "疑",
      part: null,
      strokes: [7, 8],
      label: null,
      reason: null,
    };
    await assertSucceeds(setDoc(ref(db, path(piece)), report(piece)));
  });

  it("accepts characters outside the Basic Multilingual Plane", async () => {
    const side: PartReport = {
      char: "𠀀",
      parent: "𦰩",
      part: "𠀁",
      strokes: [0, 1, 2],
      label: "clay",
      reason: null,
    };
    await assertSucceeds(setDoc(ref(db, path(side)), report(side)));
  });

  it("accepts the strokes of a large part", async () => {
    const big: PartReport = {
      ...arrow,
      strokes: Array.from({ length: 30 }, (_, i) => i),
    };
    await assertSucceeds(setDoc(ref(db, path(big)), report(big)));
  });

  it("accepts a second report of the same part", async () => {
    await assertSucceeds(setDoc(ref(db, path(arrow)), report(arrow)));
    await assertSucceeds(setDoc(ref(db, path(arrow)), report(arrow)));
  });

  it("rejects an extra field, a missing field or a wrong type", async () => {
    await assertFails(setDoc(ref(db, path(arrow)), report(arrow, { note: "bad" })));
    const { label: _label, ...noLabel } = report(arrow);
    await assertFails(setDoc(ref(db, path(arrow)), noLabel));
    await assertFails(setDoc(ref(db, path(arrow)), report(arrow, { strokes: "7,8" })));
    await assertFails(setDoc(ref(db, path(arrow)), report(arrow, { strokes: [] })));
    await assertFails(setDoc(ref(db, path(arrow)), report(arrow, { label: 3 })));
    await assertFails(setDoc(ref(db, path(arrow)), report(arrow, { char: "" })));
    await assertFails(setDoc(ref(db, path(arrow)), report(arrow, { parent: null })));
  });

  it("accepts a reason, and a report with no reason from an older bundle", async () => {
    const reasoned: PartReport = { ...arrow, reason: "The arrow is not here" };
    await assertSucceeds(setDoc(ref(db, path(reasoned)), report(reasoned)));
    const { reason: _reason, ...older } = report(arrow);
    await assertSucceeds(setDoc(ref(db, path(arrow)), older));
  });

  it("rejects an empty reason, a reason too long or a reason that is not text", async () => {
    await assertFails(setDoc(ref(db, path(arrow)), report(arrow, { reason: "" })));
    await assertFails(setDoc(ref(db, path(arrow)), report(arrow, { reason: "x".repeat(501) })));
    await assertFails(setDoc(ref(db, path(arrow)), report(arrow, { reason: 3 })));
  });

  it("rejects an id that is not a character and its strokes", async () => {
    await assertFails(setDoc(ref(db, "users/user-1/partReports/arrow"), report(arrow)));
  });

  it("rejects a label too long for the labels file", async () => {
    await assertFails(
      setDoc(ref(db, path(arrow)), report(arrow, { label: "x".repeat(201) })),
    );
  });

  it("keeps one user out of another user's reports", async () => {
    await assertFails(setDoc(ref(otherDb, path(arrow)), report(arrow)));
    await assertSucceeds(setDoc(ref(db, path(arrow)), report(arrow)));
    await assertFails(getDoc(ref(otherDb, path(arrow))));
  });
});

describe("sentencePractice", () => {
  const path = "users/user-1/sentencePractice/42";
  const grade = (over: Partial<SentenceGrade> = {}): SentenceGrade => ({
    wordId: 42,
    sentenceId: "4abe78e382",
    tab: "comprehend",
    grade: "right",
    mode: "audio",
    answerMs: 4200,
    revealed: false,
    lookups: 1,
    at: new Date(),
    lapses: { MC: 2, MP: 0 },
    ...over,
  });
  const write = (d: Firestore, g: SentenceGrade) =>
    setDoc(ref(d, path), sentencePracticeUpdate(g, Timestamp.now()), {
      merge: true,
    });

  it("accepts the update of each tab, and a second grade of the same word", async () => {
    await assertSucceeds(write(db, grade()));
    await assertSucceeds(
      write(db, grade({ tab: "compose", grade: "wrong", lapses: { PM: 0, CM: 1 } })),
    );
    await assertSucceeds(write(db, grade({ sentenceId: "other" })));
    await assertSucceeds(getDoc(ref(db, path)));
  });

  it("accepts an entry with no lapse snapshot, as the app wrote before it", async () => {
    const at = Timestamp.now();
    await assertSucceeds(
      setDoc(ref(db, path), {
        comprehend: { lastPractised: at, lastResult: "right", seen: { s: at } },
      }),
    );
  });

  it("rejects a lapse snapshot with an unknown direction or a count that is not a whole number", async () => {
    const at = Timestamp.now();
    const entry = (lapses: unknown) => ({
      comprehend: { lastPractised: at, lastResult: "right", seen: { s: at }, lapses },
    });
    await assertFails(setDoc(ref(db, path), entry({ PC: 1 })));
    await assertFails(setDoc(ref(db, path), entry({ MC: 1.5 })));
    await assertFails(setDoc(ref(db, path), entry({ MC: -1 })));
    await assertFails(setDoc(ref(db, path), entry("none")));
  });

  it("rejects an unknown tab, an unknown result or an extra field", async () => {
    const at = Timestamp.now();
    const entry = { lastPractised: at, lastResult: "right", seen: { s: at } };
    await assertFails(setDoc(ref(db, path), { listen: entry }));
    await assertFails(
      setDoc(ref(db, path), { comprehend: { ...entry, lastResult: "ok" } }),
    );
    await assertFails(
      setDoc(ref(db, path), { comprehend: { ...entry, note: "x" } }),
    );
    await assertFails(
      setDoc(ref(db, path), {
        comprehend: { ...entry, lastPractised: "today" },
      }),
    );
  });

  it("keeps one user out of another user's practice", async () => {
    await assertFails(write(otherDb, grade()));
    await assertSucceeds(write(db, grade()));
    await assertFails(getDoc(ref(otherDb, path)));
  });
});

describe("sentenceLog", () => {
  const path = "users/user-1/sentenceLog/log-1";
  const entry = (over: Partial<AnswerGrade> = {}) =>
    sentenceLogDocument(
      {
        wordId: 42,
        sentenceId: "4abe78e382",
        tab: "comprehend",
        grade: "wrong",
        mode: "text",
        answerMs: 6100,
        revealed: true,
        lookups: 0,
        options: ["d1", "4abe78e382", "d2", "d3"],
        picked: "d2",
        at: new Date(),
        ...over,
      },
      Timestamp.now(),
    );

  /** The version 3 entry of a free Compose answer (#597). */
  const attemptsEntry = (over: Partial<AttemptsGrade> = {}) =>
    sentenceLogDocument(
      {
        wordId: 42,
        sentenceId: "4abe78e382",
        tab: "compose",
        grade: "wrong",
        mode: "audio",
        gaveUp: false,
        lookups: 1,
        attempts: [
          { answer: "我在学中文", answerMs: 8200, lookups: 1 },
          { answer: "我学中文。", answerMs: 14100, lookups: 0 },
        ],
        at: new Date(),
        ...over,
      },
      Timestamp.now(),
    );

  it("accepts the version 4 entry of a Comprehend pick", async () => {
    expect(entry()).toMatchObject({ version: 4, picked: "d2" });
    await assertSucceeds(setDoc(ref(db, path), entry()));
    await assertSucceeds(
      setDoc(
        ref(db, "users/user-1/sentenceLog/log-2"),
        entry({ grade: "right", picked: "4abe78e382", options: ["4abe78e382", "d1"] }),
      ),
    );
  });

  it("still accepts the version 2 entry of a self-grade, from a bundle before #601", async () => {
    const { options: _options, picked: _picked, ...selfGrade } = entry();
    await assertSucceeds(setDoc(ref(db, path), { ...selfGrade, version: 2 }));
  });

  it("rejects a version 4 entry whose pick or sentence is not an option, or whose grade is not its pick", async () => {
    await assertFails(setDoc(ref(db, path), entry({ picked: "d9" })));
    await assertFails(setDoc(ref(db, path), entry({ options: ["d1", "d2", "d3", "d4"], picked: "d2" })));
    await assertFails(setDoc(ref(db, path), entry({ grade: "right" })));
    await assertFails(setDoc(ref(db, path), entry({ grade: "wrong", picked: "4abe78e382" })));
  });

  it("rejects a version 4 entry with one option or more than four, or an unknown field", async () => {
    await assertFails(setDoc(ref(db, path), entry({ options: ["4abe78e382"], picked: "4abe78e382", grade: "right" })));
    await assertFails(
      setDoc(ref(db, path), entry({ options: ["4abe78e382", "d1", "d2", "d3", "d4"] })),
    );
    await assertFails(setDoc(ref(db, path), { ...entry(), gradedBy: "auto" }));
    const { picked: _picked, ...noPick } = entry();
    await assertFails(setDoc(ref(db, path), noPick));
  });

  it("accepts the version 4 entry of a free Compose answer, with its attempts", async () => {
    const free = attemptsEntry();
    expect(free).toMatchObject({ version: 4, gaveUp: false });
    expect(free).not.toHaveProperty("answer");
    await assertSucceeds(setDoc(ref(db, path), free));
    await assertSucceeds(
      setDoc(
        ref(db, "users/user-1/sentenceLog/log-2"),
        attemptsEntry({
          gaveUp: true,
          attempts: Array.from({ length: 10 }, () => ({
            answer: "我",
            answerMs: 1,
            lookups: 0,
          })),
        }),
      ),
    );
  });

  it("rejects a version 2 entry of a free Compose answer", async () => {
    const free = { ...entry({ tab: "compose" }), input: "free", answer: "我" };
    await assertFails(setDoc(ref(db, path), free));
    const { input: _input, ...noInput } = free;
    await assertFails(setDoc(ref(db, path), noInput));
  });

  it("rejects a version 4 entry with no attempt, too many, or a bad attempt", async () => {
    const free = attemptsEntry();
    const attempt = { answer: "我", answerMs: 1200, lookups: 0 };
    await assertFails(setDoc(ref(db, path), { ...free, attempts: [] }));
    await assertFails(
      setDoc(ref(db, path), {
        ...free,
        attempts: Array.from({ length: 11 }, () => attempt),
      }),
    );
    await assertFails(
      setDoc(ref(db, path), {
        ...free,
        attempts: [attempt, { ...attempt, answer: "我".repeat(501) }],
      }),
    );
    await assertFails(
      setDoc(ref(db, path), {
        ...free,
        attempts: [{ ...attempt, lookups: "0" }],
      }),
    );
    await assertFails(
      setDoc(ref(db, path), { ...free, attempts: [{ ...attempt, score: 1 }] }),
    );
    await assertFails(setDoc(ref(db, path), { ...free, attempts: ["我"] }));
  });

  it("rejects a version 4 entry with a wrong field type, an old field, or another tab", async () => {
    const free = attemptsEntry();
    await assertFails(setDoc(ref(db, path), { ...free, gaveUp: "no" }));
    await assertFails(setDoc(ref(db, path), { ...free, lookups: 1.5 }));
    await assertFails(setDoc(ref(db, path), { ...free, answer: "我" }));
    await assertFails(setDoc(ref(db, path), { ...free, tab: "comprehend" }));
    await assertFails(setDoc(ref(db, path), { ...free, version: 2 }));
  });

  it("accepts the version 4 entry of a tile answer, with its input and its tiles with their kinds", async () => {
    const tiles = [
      { text: "我", kind: "answer" },
      { text: "书", kind: "answer" },
      { text: "输", kind: "homophone" },
      { text: "你", kind: "lookalike" },
      { text: "吃", kind: "common" },
      { text: "过", kind: "list" },
      { text: "他们", kind: "word" },
    ] as const;
    const tileEntry = attemptsEntry({ input: "tiles", tiles: [...tiles] });
    expect(tileEntry).toMatchObject({ version: 4, input: "tiles", tiles });
    await assertSucceeds(setDoc(ref(db, path), tileEntry));
    // The longest entry stays inside the limit of 1000 expressions.
    await assertSucceeds(
      setDoc(
        ref(db, "users/user-1/sentenceLog/log-2"),
        attemptsEntry({
          input: "tiles",
          tiles: Array.from({ length: 24 }, () => ({ text: "我们", kind: "answer" as const })),
          attempts: Array.from({ length: 10 }, () => ({ answer: "我".repeat(20), answerMs: 1, lookups: 0 })),
        }),
      ),
    );
  });

  it("still accepts the version 3 entry of a tile answer, with plain tiles, from a bundle before #645", async () => {
    const tileEntry = { ...attemptsEntry(), version: 3, input: "tiles", tiles: "书我输看树吃".split("") };
    await assertSucceeds(setDoc(ref(db, path), tileEntry));
    await assertSucceeds(
      setDoc(ref(db, "users/user-1/sentenceLog/log-2"), {
        ...tileEntry,
        tiles: Array.from({ length: 28 }, () => "我"),
      }),
    );
  });

  it("rejects a bad input, tiles with no input, too many tiles, a tile of the other version, or a version 2 tile answer", async () => {
    const tileEntry = attemptsEntry({ input: "tiles", tiles: [{ text: "我", kind: "answer" }] });
    await assertFails(setDoc(ref(db, path), { ...tileEntry, input: "voice" }));
    const { input: _input, ...noInput } = tileEntry;
    await assertFails(setDoc(ref(db, path), noInput));
    const { tiles: _tiles, ...noTiles } = tileEntry;
    await assertFails(setDoc(ref(db, path), noTiles));
    await assertFails(
      setDoc(ref(db, path), {
        ...tileEntry,
        tiles: Array.from({ length: 25 }, () => ({ text: "我", kind: "answer" })),
      }),
    );
    await assertFails(
      setDoc(ref(db, path), { ...tileEntry, version: 3, tiles: Array.from({ length: 29 }, () => "我") }),
    );
    // The first tile shows the shape of its version.
    await assertFails(setDoc(ref(db, path), { ...tileEntry, tiles: ["我"] }));
    await assertFails(setDoc(ref(db, path), { ...tileEntry, tiles: [{ text: "我", kind: "guess" }] }));
    await assertFails(setDoc(ref(db, path), { ...tileEntry, version: 3 }));
    await assertFails(
      setDoc(ref(db, path), {
        ...entry({ tab: "compose" }),
        input: "tiles",
        answer: "我",
        tiles: ["我"],
      }),
    );
  });

  it("rejects an unknown tab or an extra field", async () => {
    await assertFails(setDoc(ref(db, path), { ...entry(), tab: "listen" }));
    await assertFails(setDoc(ref(db, path), { ...entry(), score: 80 }));
    // Only a Compose task has an answer.
    await assertFails(setDoc(ref(db, path), { ...entry(), answer: "我" }));
    await assertFails(setDoc(ref(db, path), { ...entry(), input: "free" }));
  });

  it("is write-once", async () => {
    await assertSucceeds(setDoc(ref(db, path), entry()));
    await assertFails(updateDoc(ref(db, path), { grade: "right" }));
    await assertFails(deleteDoc(ref(db, path)));
  });

  it("keeps one user out of another user's log", async () => {
    await assertFails(setDoc(ref(otherDb, path), entry()));
    await assertSucceeds(setDoc(ref(db, path), entry()));
    await assertFails(getDoc(ref(otherDb, path)));
  });
});
