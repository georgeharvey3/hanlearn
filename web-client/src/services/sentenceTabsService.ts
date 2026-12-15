import { Word } from '../types/models';
import { getUserWords } from './wordService';
import { loadPractice } from './sentencePracticeService';
import { sentenceIndexOf } from './sentenceService';
import { Step, untracked } from './loadTracker';
import { PracticeByWord, SentenceIndex, gatedWords, eligibleCount } from '../utils/sentenceQueue';
import { SENTENCE_TABS, SentenceTab } from '../utils/sentenceSettings';

/**
 * What the Comprehend and Compose tabs read to build their queue (#489): every
 * word of the learner, the `sentencePractice` documents, and the sentence ids of
 * the words that pass a gate. The sentence files load only for those words.
 */
export interface QueueData {
  words: Word[];
  practice: PracticeByWord;
  index: SentenceIndex;
}

/** `step` names each read for the load tracker (#664). */
export async function loadQueueData(
  userId: string,
  tabs: readonly SentenceTab[],
  now: Date,
  step: Step = untracked,
): Promise<QueueData> {
  const [words, practice] = await Promise.all([
    step('words', () => getUserWords(userId)),
    step('practice', () => loadPractice(userId)),
  ]);
  const candidates = new Set<string>();
  for (const tab of tabs) {
    for (const word of gatedWords(words, tab, now)) candidates.add(word.simp);
  }
  const index = await step('sentences', () => sentenceIndexOf(Array.from(candidates)));
  return { words, practice, index };
}

/** Whether a tab has something to practise, and how many words it could practise now. */
export interface TabStatus {
  ready: boolean;
  count: number;
}

export type TabStatuses = Record<SentenceTab, TabStatus>;

export function tabStatuses(data: QueueData, now: Date): TabStatuses {
  const status = (tab: SentenceTab): TabStatus => {
    const count = eligibleCount({ ...data, tab, now });
    return { ready: count > 0, count };
  };
  return { comprehend: status('comprehend'), compose: status('compose') };
}

export async function loadTabStatuses(userId: string, now: Date): Promise<TabStatuses> {
  return tabStatuses(await loadQueueData(userId, SENTENCE_TABS, now), now);
}
