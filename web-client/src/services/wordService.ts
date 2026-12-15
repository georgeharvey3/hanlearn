import {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  updateDoc,
  query,
  where,
  orderBy,
  Timestamp,
  writeBatch,
  arrayUnion,
  arrayRemove,
  deleteField,
  type DocumentReference,
  type FieldValue,
  type WriteBatch,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import {
  DIRECTIONS,
  Direction,
  DirectionState,
  DirectionStates,
  Word,
  WordDirectionResults,
  WordList,
} from '../types/models';
import { fillDirections } from '../utils/directions';
import { ALL_LISTS_ID, DEFAULT_LIST_ID } from '../utils/activeList';
import {
  bankOf,
  buriedDueDate,
  buryDays,
  currentMemory,
  dueDateFrom,
  elapsedDays,
  nextLapses,
  nextMemory,
} from '../utils/scheduling';
import {
  cachedSearch,
  searchDictionary,
  lookupCharacter,
  lookupCharacterByTrad,
  warmEnglishSearch as warmEnglishSearchCall,
} from './dictionaryService';
import { SearchMode } from '../utils/searchMode';
import { sizeBudget } from '../utils/dashboard';
import { planSession, readSessionSettings } from '../components/Test/Logic/TestLogic';
import type { ListStats } from '../types/store';
import { CharSet } from '../utils/charSet';
import { addSessionToBatch } from './retentionService';
import { recordReviewLog, reviewEntry, type ReviewLogEntry } from './reviewLogService';
import type { ReviewOutcome } from '../utils/retention';
import {
  amendedMeaningSchema,
  customWordTextSchema,
  customWordMeaningSchema,
} from '../validation/schemas';

interface StoredDirectionState {
  /**
   * Derived from the interval. It stays in the document because the read path,
   * the dashboard and `isNewWord` all read a bank, and because a document
   * written before the interval existed holds nothing else to schedule from.
   */
  bank: number;
  dueDate: Timestamp;
  /**
   * The days after which the recall probability of this direction is 0.9.
   * Absent reads as the interval, which measures the same thing.
   */
  stability?: number;
  /** How much one review moves the stability, from 1 to 10. Absent reads from the ease. */
  difficulty?: number;
  /**
   * Days between one review of this direction and the next. Absent reads as the
   * interval of the bank, so a document written before the field existed keeps
   * the schedule it had and needs no migration.
   */
  interval?: number;
  /**
   * The multiplier of the calculation that FSRS replaced. It is read and not
   * written: a direction that holds an ease seeds its difficulty from it.
   */
  ease?: number;
  /** When this direction was last reviewed. Absent gives a review no delay credit. */
  lastReview?: Timestamp;
  /**
   * How many tone errors this direction has collected, over every session that
   * asked it. Absent reads as 0, so a document written before the counter
   * existed needs no migration.
   */
  toneErrors?: number;
  /**
   * How many times the learner has failed to recall this direction after
   * learning it. Absent reads as 0, so a document written before the counter
   * existed needs no migration, and it starts counting from its next failure.
   */
  lapses?: number;
}

interface UserWordDocument {
  wordId: string;
  wordData: {
    simp: string;
    trad: string;
    pinyin: string;
    meaning: string;
  };
  amendedMeaning: string | null;
  // `bank` and `dueDate` are derived: the lowest bank and the earliest due date
  // across the directions. They stay at the top level because Firestore cannot
  // range-query five map fields, so getDueUserWords, getListStats and
  // getDashboardStats keep their existing queries and indexes.
  bank: number;
  dueDate: Timestamp;
  addedAt: Timestamp;
  /** The lists that hold the word, never empty. A word that leaves its last list is deleted. */
  listIds?: string[];
  /**
   * The one list of a document written before a word could be in more than
   * one. The backfill replaces it with `listIds`, and the read path reads it as
   * a one-item `listIds` until then.
   */
  listId?: string;
  directions?: Partial<Record<Direction, StoredDirectionState>>;
}

/** Firestore writes at most 500 operations in one batch. */
const BATCH_LIMIT = 500;

/**
 * The lists that hold a word. A document the backfill has not reached reads its
 * single `listId`, and one with neither field is in General.
 */
function readListIds(data: Pick<UserWordDocument, 'listIds' | 'listId'>): string[] {
  if (data.listIds && data.listIds.length > 0) return data.listIds;
  return [data.listId || DEFAULT_LIST_ID];
}

/**
 * Read the stored directions map into the client shape, converting each
 * Timestamp to a date string. A document written before the map existed has no
 * `directions` field, and fillDirections then derives all five entries from the
 * top-level bank and due date.
 */
function readDirections(data: UserWordDocument): DirectionStates {
  const stored: Partial<Record<Direction, Partial<DirectionState>>> = {};
  for (const direction of DIRECTIONS) {
    const entry = data.directions?.[direction];
    if (!entry) continue;
    stored[direction] = {
      level: entry.bank,
      dueDate: entry.dueDate ? formatDate(entry.dueDate.toDate()) : undefined,
      lapses: entry.lapses,
      interval: entry.interval,
    };
  }
  return fillDirections(stored, data.bank, formatDate(data.dueDate.toDate()));
}

/**
 * Build the stored form of a directions map, with every direction at the same
 * bank and due date.
 */
function storedDirections(
  bank: number,
  dueDate: Timestamp,
): Record<Direction, StoredDirectionState> {
  return DIRECTIONS.reduce(
    (acc, direction) => {
      acc[direction] = { bank, dueDate };
      return acc;
    },
    {} as Record<Direction, StoredDirectionState>,
  );
}

/**
 * The stored directions of a document, with any direction the document lacks
 * derived from its top-level bank and due date. A document the migration has
 * not reached yet therefore behaves exactly like one it has.
 */
function currentDirections(data: UserWordDocument): Record<Direction, StoredDirectionState> {
  const derived = storedDirections(data.bank, data.dueDate);
  const stored = data.directions;
  if (!stored) return derived;
  return DIRECTIONS.reduce(
    (acc, direction) => {
      acc[direction] = stored[direction] ?? derived[direction];
      return acc;
    },
    {} as Record<Direction, StoredDirectionState>,
  );
}

/** The lowest bank across the directions. Written to the derived top-level field. */
function lowestBank(directions: Record<Direction, StoredDirectionState>): number {
  return DIRECTIONS.reduce((min, direction) => Math.min(min, directions[direction].bank), 5);
}

/** The earliest due date across the directions. Written to the derived top-level field. */
function earliestDueDate(directions: Record<Direction, StoredDirectionState>): Timestamp {
  return DIRECTIONS.map((direction) => directions[direction].dueDate).reduce((earliest, dueDate) =>
    dueDate.toDate().getTime() < earliest.toDate().getTime() ? dueDate : earliest,
  );
}

function mapDocumentToWord(
  doc: { id: string; data: () => UserWordDocument },
  includeDueDate = false,
): Word {
  const data = doc.data();
  const word: Word = {
    id: parseInt(doc.id),
    simp: data.wordData.simp,
    trad: data.wordData.trad,
    pinyin: data.wordData.pinyin,
    meaning: data.amendedMeaning || data.wordData.meaning,
    level: data.bank,
    ammended_meaning: data.amendedMeaning || undefined,
    listIds: readListIds(data),
    // Always present, whatever includeDueDate asks for: the session queue reads
    // the per-direction due dates from words that getDueUserWords returned.
    directions: readDirections(data),
  };
  if (includeDueDate) {
    word.due_date = formatDate(data.dueDate.toDate());
  }
  return word;
}

// ─── Word List CRUD ──────────────────────────────────────────────────────────

/**
 * Get all word lists for a user. Always includes the built-in "General" list.
 */
export const getUserWordLists = async (userId: string): Promise<WordList[]> => {
  const listsRef = collection(db, 'users', userId, 'wordLists');
  const q = query(listsRef, orderBy('order', 'asc'));
  const snapshot = await getDocs(q);

  const lists: WordList[] = snapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      name: data.name,
      createdAt: data.createdAt?.toDate?.() ? formatDate(data.createdAt.toDate()) : '',
      order: data.order ?? 0,
    };
  });

  // Ensure the default list is always present
  if (!lists.find((l) => l.id === 'default')) {
    lists.unshift({
      id: 'default',
      name: 'General',
      createdAt: '',
      order: 0,
    });
  }

  return lists;
};

/**
 * Create a new word list
 */
export const createWordList = async (userId: string, name: string): Promise<WordList> => {
  // Get current lists to determine next order value
  const listsRef = collection(db, 'users', userId, 'wordLists');
  const snapshot = await getDocs(listsRef);
  const maxOrder = snapshot.docs.reduce((max, doc) => {
    const order = doc.data().order ?? 0;
    return order > max ? order : max;
  }, 0);

  const listData = {
    name,
    createdAt: Timestamp.now(),
    order: maxOrder + 1,
  };

  const docRef = await addDoc(listsRef, listData);

  return {
    id: docRef.id,
    name,
    createdAt: formatDate(new Date()),
    order: maxOrder + 1,
  };
};

/**
 * Rename a word list
 */
export const renameWordList = async (
  userId: string,
  listId: string,
  newName: string,
): Promise<void> => {
  const listRef = doc(db, 'users', userId, 'wordLists', listId);
  await updateDoc(listRef, { name: newName });
};

/**
 * Delete a word list. A word of the list that is in no other list is deleted
 * with its schedule; a word that is in another list stays, without this list.
 */
export const deleteWordList = async (userId: string, listId: string): Promise<void> => {
  if (listId === DEFAULT_LIST_ID) {
    throw new Error('Cannot delete the default word list');
  }

  const userWordsRef = collection(db, 'users', userId, 'userWords');
  const q = query(userWordsRef, where('listIds', 'array-contains', listId));
  const snapshot = await getDocs(q);
  const listRef = doc(db, 'users', userId, 'wordLists', listId);

  // Reserve one slot of each batch for the list document, which goes in the last.
  const WORDS_PER_BATCH = BATCH_LIMIT - 1;
  let i = 0;
  do {
    const chunk = snapshot.docs.slice(i, i + WORDS_PER_BATCH);
    const batch = writeBatch(db);
    chunk.forEach((wordDoc) => {
      const listIds = readListIds(wordDoc.data() as UserWordDocument);
      if (listIds.every((id) => id === listId)) {
        batch.delete(wordDoc.ref);
      } else {
        batch.update(wordDoc.ref, { listIds: arrayRemove(listId) });
      }
    });
    i += WORDS_PER_BATCH;
    if (i >= snapshot.docs.length) batch.delete(listRef);
    await batch.commit();
  } while (i < snapshot.docs.length);
};

// ─── Word Operations ─────────────────────────────────────────────────────────

/**
 * Get all words in a user's word list, sorted by due date.
 * Optionally filtered by listId.
 */
export const getUserWords = async (userId: string, listId?: string): Promise<Word[]> => {
  const userWordsRef = collection(db, 'users', userId, 'userWords');
  let q;
  if (listId) {
    q = query(userWordsRef, where('listIds', 'array-contains', listId), orderBy('dueDate', 'asc'));
  } else {
    q = query(userWordsRef, orderBy('dueDate', 'asc'));
  }
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => mapDocumentToWord(doc as any, true));
};

/**
 * One word of the learner, from any list, or null when the learner does not
 * have it. The word page reads it when the active list does not hold the
 * word (#562).
 */
export const getUserWord = async (userId: string, wordId: number): Promise<Word | null> => {
  const snapshot = await getDoc(doc(db, 'users', userId, 'userWords', wordId.toString()));
  return snapshot.exists() ? mapDocumentToWord(snapshot as any, true) : null;
};

/**
 * Get words that are due for review (due date <= today).
 * Optionally filtered by listId.
 */
export const getDueUserWords = async (userId: string, listId?: string): Promise<Word[]> => {
  const userWordsRef = collection(db, 'users', userId, 'userWords');
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);
  const now = Timestamp.fromDate(endOfToday);
  let q;
  if (listId) {
    q = query(
      userWordsRef,
      where('listIds', 'array-contains', listId),
      where('dueDate', '<=', now),
    );
  } else {
    q = query(userWordsRef, where('dueDate', '<=', now));
  }
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => mapDocumentToWord(doc as any));
};

/**
 * The due date of a new word. A learner with more than 9 words meets it
 * tomorrow, and one with fewer meets it today.
 */
function newWordDueDate(wordCount: number): Timestamp {
  const dueDate = new Date();
  if (wordCount > 9) {
    dueDate.setDate(dueDate.getDate() + 1);
  }
  return Timestamp.fromDate(dueDate);
}

/** The longest meaning that firestore.rules lets a new word store. */
const MEANING_LIMIT = 500;

/**
 * A dictionary meaning that fits the rules. A few CC-CEDICT entries (点, 就)
 * are longer, so the meaning is cut after its last whole sense that fits.
 */
function storableMeaning(meaning: string): string {
  if (meaning.length <= MEANING_LIMIT) return meaning;
  const cut = meaning.lastIndexOf('/', MEANING_LIMIT);
  return cut > 0 ? meaning.slice(0, cut) : meaning.slice(0, MEANING_LIMIT);
}

/** The document of a new word in one list. */
function newWordDocument(word: Word, dueDate: Timestamp, listId: string): UserWordDocument {
  return {
    wordId: word.id.toString(),
    wordData: {
      simp: word.simp,
      trad: word.trad,
      pinyin: word.pinyin,
      meaning: storableMeaning(word.meaning),
    },
    amendedMeaning: null,
    // A new word starts at bank 1 in all five directions, so the two derived
    // fields are the same values.
    bank: 1,
    dueDate,
    directions: storedDirections(1, dueDate),
    addedAt: Timestamp.now(),
    listIds: [listId],
  };
}

/**
 * The `listIds` write that puts a word the learner has into one more list. A
 * document the backfill has not reached holds its list in `listId`, which an
 * array union would drop, so it gets the whole array.
 */
function joinList(data: UserWordDocument, listId: string): { listIds: string[] | FieldValue } {
  return {
    listIds: data.listIds?.length ? arrayUnion(listId) : [...readListIds(data), listId],
  };
}

/**
 * Add a word to one of the user's lists.
 *
 * A word the learner already has goes into the list and keeps its schedule:
 * only `listIds` is written. Returns that word as it now stands, or null when
 * the word is new and was created due as a new word.
 */
export const addWordToList = async (
  userId: string,
  word: Word,
  listId: string = DEFAULT_LIST_ID,
): Promise<Word | null> => {
  const userWordRef = doc(db, 'users', userId, 'userWords', word.id.toString());
  const existing = await getDoc(userWordRef);
  if (existing.exists()) {
    const data = existing.data() as UserWordDocument;
    const listIds = readListIds(data);
    await updateDoc(userWordRef, joinList(data, listId));
    return {
      ...mapDocumentToWord(existing as any, true),
      listIds: listIds.includes(listId) ? listIds : [...listIds, listId],
    };
  }

  const userWordsRef = collection(db, 'users', userId, 'userWords');
  const snapshot = await getDocs(userWordsRef);
  await setDoc(userWordRef, newWordDocument(word, newWordDueDate(snapshot.size), listId));
  return null;
};

/**
 * Take a word out of one list. A word that leaves its last list is deleted
 * with its schedule. Without a list, the word is deleted from every list.
 *
 * Returns true when the word was deleted.
 */
export const removeWordFromList = async (
  userId: string,
  wordId: number,
  listId?: string,
): Promise<boolean> => {
  const wordRef = doc(db, 'users', userId, 'userWords', wordId.toString());
  if (listId !== undefined) {
    const snapshot = await getDoc(wordRef);
    if (snapshot.exists()) {
      const data = snapshot.data() as UserWordDocument;
      const listIds = readListIds(data);
      if (listIds.some((id) => id !== listId)) {
        await updateDoc(wordRef, {
          listIds: data.listIds?.length
            ? arrayRemove(listId)
            : listIds.filter((id) => id !== listId),
        });
        return false;
      }
    }
  }
  await deleteDoc(wordRef);
  return true;
};

/**
 * Update the meaning for a word in the user's list
 */
export const updateWordMeaning = async (
  userId: string,
  wordId: number,
  newMeaning: string,
): Promise<void> => {
  const parsed = amendedMeaningSchema.parse(newMeaning);
  const wordRef = doc(db, 'users', userId, 'userWords', wordId.toString());
  await updateDoc(wordRef, { amendedMeaning: parsed });
};

/**
 * Submit the results of a session and reschedule the directions it asked.
 *
 * Each direction carries its own memory state and due date, so a failure in one
 * leaves the other four untouched. A direction the session did not ask is
 * absent from the payload and keeps the state it already holds.
 *
 * FSRS reads the stability, the difficulty and the days since the last review,
 * and it gives the day on which the recall probability falls to the target
 * retention. See docs/adr/0009-fsrs.md.
 *
 * The tone errors of a direction are added to the count it already holds, in
 * the same batch that writes the interval, and so are the failed retrievals
 * that the leech rule counts. See
 * docs/adr/0010-partial-demotion-and-leeches.md.
 *
 * Returns the new derived due date of each word, keyed by its simplified form.
 */
export const finishTest = async (
  userId: string,
  results: WordDirectionResults[],
): Promise<Record<string, string>> => {
  const newDates: Record<string, string> = {};
  const batch = writeBatch(db);
  // One clock for the whole session, so every direction of every word measures
  // its elapsed days and its next due date from the same instant.
  const now = new Date();
  // What each graded question did, for the daily rollup the retention metrics
  // read. It is collected here because this is the only place that sees both
  // the state a direction held and the state the grade moved it to.
  const outcomes: ReviewOutcome[] = [];
  // One entry per graded question, for the review log. A buried direction
  // was not asked, so it has none.
  const reviews: ReviewLogEntry[] = [];

  for (const { word_id, directions, toneErrors, details } of results) {
    const wordRef = doc(db, 'users', userId, 'userWords', word_id.toString());
    const wordDoc = await getDoc(wordRef);

    if (!wordDoc.exists()) continue;

    const data = wordDoc.data() as UserWordDocument;
    const updated = { ...currentDirections(data) };
    // The new intervals of the asked directions, which decide how far the
    // other directions of the word are buried.
    const intervals: number[] = [];

    for (const direction of DIRECTIONS) {
      const result = directions[direction];
      // Absent means the session did not ask this direction, so it keeps its state.
      if (!result) continue;

      const current = updated[direction];
      const memory = currentMemory(current);
      const elapsed = elapsedDays(current.lastReview?.toDate(), now, memory.interval);
      const next = nextMemory(memory, result, elapsed, now);

      const collected = (current.toneErrors ?? 0) + (toneErrors?.[direction] ?? 0);
      const lapses = nextLapses(current.lapses ?? 0, memory, result);
      const bank = bankOf(next.interval);
      intervals.push(next.interval);

      outcomes.push({
        direction,
        result,
        // A direction with no stability has never been recalled, so this
        // question formed the memory rather than testing it.
        learned: memory.stability > 0,
        bankBefore: current.bank,
        bankAfter: bank,
      });

      reviews.push(
        reviewEntry({
          wordId: word_id,
          direction,
          grade: result,
          toneErrors: toneErrors?.[direction] ?? 0,
          detail: details?.[direction],
          memory,
          lastReview: current.lastReview ?? null,
          elapsed,
          next,
        }),
      );

      updated[direction] = {
        // The bank is derived from the interval, and it is written in the same
        // object, so the two never disagree.
        bank,
        dueDate: Timestamp.fromDate(dueDateFrom(next.interval, now)),
        stability: next.stability,
        difficulty: next.difficulty,
        interval: next.interval,
        lastReview: Timestamp.fromDate(now),
        // A direction that has never collected a tone error stays without the
        // field, so a session of correct tones writes nothing new.
        ...(collected > 0 ? { toneErrors: collected } : {}),
        // The same for the failed retrievals, which the leech rule counts.
        ...(lapses > 0 ? { lapses } : {}),
      };
    }

    // Bury the directions the session did not ask, so that a word whose
    // directions fell due together does not come back the next day for each
    // of them in turn, and a word just answered does not come back the same
    // day in another direction, with the answer still fresh. A miss buries
    // too: the missed direction's own short interval brings the word back.
    // Only the due date moves. See docs/adr/0016-bury-sibling-directions.md.
    if (intervals.length > 0) {
      const days = buryDays(Math.min(...intervals));
      for (const direction of DIRECTIONS) {
        if (directions[direction]) continue;
        const sibling = updated[direction];
        const dueDate = sibling.dueDate.toDate();
        const buried = buriedDueDate(dueDate, days, now);
        if (buried !== dueDate) {
          updated[direction] = { ...sibling, dueDate: Timestamp.fromDate(buried) };
        }
      }
    }

    const derivedDueDate = earliestDueDate(updated);

    batch.update(wordRef, {
      directions: updated,
      // Both derived fields are rewritten in the same batch as the directions,
      // so the queryable values never disagree with the map.
      bank: lowestBank(updated),
      dueDate: derivedDueDate,
    });

    newDates[data.wordData.simp] = formatDate(derivedDueDate.toDate());
  }

  // In the same batch as the reschedules: the session records what it measured
  // and what it scheduled together, or neither.
  addSessionToBatch(batch, userId, outcomes, now);

  await batch.commit();

  // Outside the batch: a review log that fails to save must not lose the
  // session. It is not awaited, and it reports its own failure.
  void recordReviewLog(userId, reviews, now);
  return newDates;
};

/**
 * The search of the Add Words screen: hanzi, pinyin or English, ranked by the
 * dictionarySearch Cloud Function.
 */
export const searchWord = async (
  query: string,
  charSet: CharSet,
  mode: SearchMode,
): Promise<Word[]> => {
  return searchDictionary(query, charSet, mode);
};

/** The kept answer of an Add Words search, or undefined when it is not kept. */
export const cachedSearchWord = (
  query: string,
  charSet: CharSet,
  mode: SearchMode,
): Word[] | undefined => cachedSearch(query, charSet, mode);

/** Warm the English search of a function instance, without waiting for it. */
export const warmEnglishSearch = (): void => warmEnglishSearchCall();

/**
 * Add a custom word that isn't in the dictionary.
 * Constructs pinyin and the counterpart character set from constituent character lookups
 * using the static dictionary. Supports both simplified and traditional input.
 */
export const addCustomWord = async (
  userId: string,
  text: string,
  meaning: string,
  charSet: 'simp' | 'trad' = 'trad',
  listId: string = DEFAULT_LIST_ID,
): Promise<Word> => {
  const validatedText = customWordTextSchema.parse(text);
  const validatedMeaning = customWordMeaningSchema.parse(meaning);

  let pinyin = '';
  let simp = '';
  let trad = '';

  const lookupFn = charSet === 'simp' ? lookupCharacter : lookupCharacterByTrad;

  for (let i = 0; i < validatedText.length; i++) {
    const char = validatedText[i];
    const charData = await lookupFn(char);

    if (charData) {
      if (pinyin && charData.pinyin) pinyin += ' ';
      pinyin += charData.pinyin || '';
      // Each lookup gives the counterpart of the character set that it reads.
      const counterpart = 'trad' in charData ? charData.trad : charData.simp;
      if (charSet === 'simp') {
        simp += char;
        trad += counterpart || char;
      } else {
        trad += char;
        simp += counterpart || char;
      }
    } else {
      simp += char;
      trad += char;
    }
  }

  // Generate a unique ID for the custom word (negative to avoid collision with dictionary IDs)
  const wordId = -Date.now();

  // Add to user's word list (custom words are stored directly in userWords, not in a global words collection)
  const word: Word = {
    id: wordId,
    simp,
    trad,
    pinyin,
    meaning: validatedMeaning,
    listIds: [listId],
  };
  await addWordToList(userId, word, listId);

  return word;
};

/**
 * Set the lists that hold a word. The schedule does not change. An empty set is
 * refused: every word is in at least one list.
 */
export const setListsOfWord = async (
  userId: string,
  wordId: number,
  listIds: string[],
): Promise<void> => {
  if (listIds.length === 0) {
    throw new Error('A word must be in at least one list');
  }
  const wordRef = doc(db, 'users', userId, 'userWords', wordId.toString());
  await updateDoc(wordRef, { listIds });
};

// ─── Premade lists ───────────────────────────────────────────────────────────

/** The learner's words, by word ID, from one read of the whole collection. */
async function readHeldWords(userId: string): Promise<Map<string, UserWordDocument>> {
  const snapshot = await getDocs(collection(db, 'users', userId, 'userWords'));
  return new Map(snapshot.docs.map((d) => [d.id, d.data() as UserWordDocument]));
}

/** The learner's words among these, from any list, with their due dates. */
export const getHeldWords = async (userId: string, wordIds: number[]): Promise<Word[]> => {
  const held = await readHeldWords(userId);
  return wordIds.flatMap((id) => {
    const data = held.get(id.toString());
    return data ? [mapDocumentToWord({ id: id.toString(), data: () => data }, true)] : [];
  });
};

export interface PremadeListResult {
  list: WordList;
  /** The words the import created, as new words. */
  added: number;
  /** The words the learner had, which kept their schedule and joined the list. */
  held: number;
}

/**
 * Add a premade list: make a word list with its name, and put each of its
 * words in it. A word the learner has keeps its schedule and its other lists.
 * Every other word is created as a new word, due like a word added by hand.
 *
 * The new words share one due date, and the session ranks words due on the
 * same day in a random order, so the order of the source does not set the
 * order of study.
 *
 * If a batch fails, the new list is deleted with the delete rule of a list:
 * the words the import created are in no other list, so they go with it, and
 * the words the learner had keep their schedule. The error is then rethrown.
 */
export const addPremadeList = async (
  userId: string,
  name: string,
  entries: Word[],
): Promise<PremadeListResult> => {
  const heldWords = await readHeldWords(userId);
  const list = await createWordList(userId, name);
  const dueDate = newWordDueDate(heldWords.size);

  const writes: ((batch: WriteBatch) => void)[] = [];
  let held = 0;
  for (const entry of entries) {
    const ref = doc(db, 'users', userId, 'userWords', entry.id.toString());
    const data = heldWords.get(entry.id.toString());
    if (data) {
      held++;
      writes.push((batch) => batch.update(ref, joinList(data, list.id)));
    } else {
      writes.push((batch) => batch.set(ref, newWordDocument(entry, dueDate, list.id)));
    }
  }

  try {
    for (let i = 0; i < writes.length; i += BATCH_LIMIT) {
      const batch = writeBatch(db);
      writes.slice(i, i + BATCH_LIMIT).forEach((write) => write(batch));
      await batch.commit();
    }
  } catch (error) {
    await deleteWordList(userId, list.id);
    throw error;
  }

  return { list, added: entries.length - held, held };
};

/**
 * Get word counts (total and due) grouped by list for all of a user's words.
 * Used to show due-count badges across all lists without loading every word into Redux.
 *
 * A word counts in each list that holds it. The `__all__` entry counts each
 * word one time, so a sum over the lists is not the number of words.
 *
 * The `__all__` entry also gives the questions of the Everything session of all
 * lists, which the Study button shows. A due word is not always a question: the
 * cap on new words leaves some out, and so does a word due only in a direction
 * the settings turn off. The count reads the same plan as the Dashboard, so the
 * badge and the Everything card agree.
 */
export const getListStats = async (userId: string): Promise<Record<string, ListStats>> => {
  const userWordsRef = collection(db, 'users', userId, 'userWords');
  const snapshot = await getDocs(userWordsRef);

  const stats: Record<string, ListStats> = {};
  const dueWords: Word[] = [];
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  snapshot.docs.forEach((d) => {
    const data = d.data() as UserWordDocument;
    let isDue = false;
    if (data.dueDate) {
      const dueDate = data.dueDate.toDate();
      dueDate.setHours(0, 0, 0, 0);
      isDue = dueDate <= now;
    }
    if (isDue) dueWords.push(mapDocumentToWord({ id: d.id, data: () => data }));
    for (const listId of [...readListIds(data), ALL_LISTS_ID]) {
      if (!stats[listId]) stats[listId] = { due: 0, total: 0 };
      stats[listId].total++;
      if (isDue) stats[listId].due++;
    }
  });

  if (stats[ALL_LISTS_ID]) {
    const settings = readSessionSettings();
    stats[ALL_LISTS_ID].questions = planSession(dueWords, {
      ...settings,
      budget: sizeBudget('all', settings.budget, dueWords.length),
    }).queue.length;
  }

  return stats;
};

type WordMigration = 'listIds' | 'directions';

/** The fields one migration pass can add to, or remove from, a userWords document. */
type WordMigrationUpdate = {
  listIds?: string[];
  listId?: FieldValue;
  directions?: Record<Direction, StoredDirectionState>;
};

/**
 * Backfill missing fields on a user's userWords documents in a single pass.
 *
 * Each migration is idempotent: a document is written only when it is missing
 * the field the migration adds, and a document that is already complete costs
 * nothing beyond the read. The migrations share one pass because each of them
 * reads the whole collection, so running them together halves the reads.
 */
async function runWordMigrations(userId: string, migrations: WordMigration[]): Promise<number> {
  const userWordsRef = collection(db, 'users', userId, 'userWords');
  const snapshot = await getDocs(userWordsRef);

  const backfillListIds = migrations.includes('listIds');
  const backfillDirections = migrations.includes('directions');

  const updates: { ref: DocumentReference; data: WordMigrationUpdate }[] = [];

  for (const d of snapshot.docs) {
    const data = d.data() as UserWordDocument;
    const update: WordMigrationUpdate = {};

    // A document is done when it holds `listIds` and no `listId`, so a second
    // run writes nothing.
    if (backfillListIds && (!data.listIds?.length || data.listId !== undefined)) {
      update.listIds = readListIds(data);
      update.listId = deleteField();
    }

    if (backfillDirections) {
      const existing = data.directions;
      const isComplete = existing !== undefined && DIRECTIONS.every((dir) => existing[dir]);
      if (!isComplete) {
        // Copy the single bank and due date into every direction the document
        // is missing, and keep any direction it already holds.
        const derived = storedDirections(data.bank ?? 1, data.dueDate ?? Timestamp.now());
        update.directions = { ...derived, ...(existing ?? {}) };
      }
    }

    if (Object.keys(update).length > 0) {
      updates.push({ ref: d.ref, data: update });
    }
  }

  if (updates.length === 0) return 0;

  // Firestore batches are limited to 500 operations
  for (let i = 0; i < updates.length; i += 500) {
    const batch = writeBatch(db);
    for (const { ref, data } of updates.slice(i, i + 500)) {
      batch.update(ref, data);
    }
    await batch.commit();
  }

  return updates.length;
}

/**
 * Convert the single `listId` of each userWords document to `listIds`, and
 * remove `listId`. A document with neither field goes into General.
 * Safe to call multiple times — only writes to docs that need updating.
 *
 * The app runs this together with the directions backfill through
 * migrateUserWords. It stays exported so that either backfill can be run alone.
 */
export const migrateWordsToListIds = async (userId: string): Promise<number> => {
  return runWordMigrations(userId, ['listIds']);
};

/**
 * Backfill the per-direction scheduling map on any userWords documents written
 * before it existed, copying the single bank and due date into all five
 * directions. Safe to call multiple times — only writes to docs that need it.
 *
 * The read path synthesizes the same values for a document this has not reached
 * yet, so this migration is a cleanup rather than a prerequisite.
 */
export const migrateWordsWithoutDirections = async (userId: string): Promise<number> => {
  return runWordMigrations(userId, ['directions']);
};

/**
 * Run every userWords migration in one pass. This is what the app calls on load.
 * Returns the number of documents written.
 */
export const migrateUserWords = async (userId: string): Promise<number> => {
  return runWordMigrations(userId, ['listIds', 'directions']);
};

/**
 * Format a date as YYYY/MM/DD
 */
function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}/${month}/${day}`;
}
