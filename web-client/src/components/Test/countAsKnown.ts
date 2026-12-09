import { TestState } from './types';

/**
 * Whether the learner can count the current question as known.
 *
 * The stroke check of Hanzi Writer can count a correct stroke as a miss, and
 * five misses on one stroke fire the stroke highlight. One highlight caps a
 * drawn character (`CM`) at a lapse, and two or more grade it a fail. The
 * learner can change that grade to a pass, once, on the held reveal. An aid
 * that the learner asked for stays in the grade: after the gloss hint or the
 * outline, the grade stays, even when the stroke check capped the question
 * too. A fail from "I don't know" stays too. A typed or flashcard lapse stays
 * as it is. See issues #475 and #631.
 */
export const canCountAsKnown = (state: TestState): boolean => {
  const last = state.gradeList[state.gradeList.length - 1];
  return (
    state.awaitingContinue &&
    state.answerCategory === 'character' &&
    (state.outcome === 'lapse' || state.outcome === 'fail') &&
    !state.hintShown &&
    state.charHints.some((aid) => aid.strokes.length > 0) &&
    !state.charHints.some((aid) => aid.outline) &&
    last?.revealed !== true
  );
};
