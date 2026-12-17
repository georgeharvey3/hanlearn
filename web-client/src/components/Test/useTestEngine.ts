import { AudioSettings, QuizType, getQuizType } from '../../utils/audioSettings';
import { onFinalTranscript } from '../../utils/speechTranscript';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { pinyin } from 'pinyin-pro';

import * as testLogic from './Logic/TestLogic';
import { beep, fail, createInitialState } from './constants';
import { Props, TestState, TestStateUpdate } from './types';
import {
  AnswerMode,
  Direction,
  DirectionGrade,
  DirectionResult,
  GradeDetail,
  MAX_LOGGED_ANSWER_LENGTH,
  QueuePair,
  Word,
  WordDirectionResults,
  WordScore,
} from '../../types/models';
import { loadCharData, onCharDataError } from '../../utils/charDataLoader';
import { getHintSentence } from '../../services/sentenceService';
import * as ttsService from '../../services/ttsService';
import { reportError } from '../../services/errorReporting';
import { copy } from '../../copy';
import { colors } from '../../theme';
import { WRITER_SIZE } from './handwriting';
import { fetchAlternatives } from '../../services/dictionaryService';
import {
  AlternativeDirection,
  AnswerCategory,
  RemoteAlternatives,
  answerMatches,
  buildAlternativeIndex,
  normaliseAnswer,
  ownWordAlternatives,
  questionKey,
  takesAlternatives,
} from '../../utils/alternativeAnswers';
import { CurrentQuestion } from '../../utils/savedSession';
import { canCountAsKnown } from './countAsKnown';
import { Tone, editSyllable, heardSyllables, toneAnswer, tonedText } from '../../utils/tonePicker';
import { checkTones } from '../../utils/pinyinMarks';
import { sandhiAnswers } from '../../utils/toneSandhi';
import { breakdownOf } from '../../services/breakdownService';
import {
  CharHint,
  NO_CHAR_HINT,
  charCap,
  glossText,
  nextCharHintStep,
  worseGrade,
} from './charHint';

/**
 * Misses on one stroke before the handwriting quiz shows the stroke highlight.
 *
 * The demo shows the highlight sooner, so that a visitor sees the whole quiz in a
 * few strokes. The demo grades nothing, so the two numbers never disagree about
 * a grade the scheduler reads.
 */
const MISSES_BEFORE_HINT = 5;
const DEMO_MISSES_BEFORE_HINT = 1;

// Quiz type governing the current answer; character answers are always handwriting
const answerQuizType = (state: TestState): QuizType | null => {
  if (state.answerCategory === 'pinyin') return state.pinyinQuizType;
  if (state.answerCategory === 'meaning') return state.meaningQuizType;
  return null;
};

// The answer mode of the current question, for the review log. Only the
// handwriting direction asks for a character.
const answerMode = (state: TestState): AnswerMode =>
  state.answerCategory === 'character' ? 'handwriting' : (answerQuizType(state) ?? 'input');

/** The fields of a grade that the review log records, and no others. */
const GRADE_DETAIL_KEYS = [
  'mode',
  'position',
  'misses',
  'hint',
  'outline',
  'strokeHints',
  'revealed',
  'answerMs',
  'answer',
  'alternatives',
  'disambiguator',
  'overridden',
  'spoken',
] as const satisfies readonly (keyof GradeDetail)[];

/** How the learner got to a grade, with each field the grade does not hold left out. */
const gradeDetailOf = (grade: DirectionGrade): GradeDetail =>
  Object.fromEntries(
    GRADE_DETAIL_KEYS.filter((key) => grade[key] !== undefined).map((key) => [key, grade[key]]),
  ) as GradeDetail;

/**
 * The characters to offer a component breakdown for once a question is graded.
 *
 * Only a question that puts the character on screen has components worth
 * showing, so `MP` and `PM` — pinyin and meaning alone — get none. A `pass`
 * gets none either: the breakdown is the aid for a direction the learner has
 * just lost, which is what issue #335 asks for.
 */
const componentsToReview = (state: TestState, result: DirectionResult): string[] => {
  if (result === 'pass') return [];
  if (state.answerCategory !== 'character' && state.questionCategory !== 'character') return [];
  const chars = Array.from(state.chosenCharacter ?? '');
  // A drawn word that lapsed offers only the characters the learner missed.
  // A fail (a reveal, the outline or the stroke highlight) offers them all,
  // and so does a lapse that no one character caused.
  if (result === 'lapse' && state.missedCharIndices.length > 0) {
    return chars.filter((_, index) => state.missedCharIndices.includes(index));
  }
  return chars;
};

/** The miss list with `index` added once. */
const withMissedChar = (missed: number[], index: number): number[] =>
  missed.includes(index) ? missed : missed.concat(index);

/**
 * The state after a change to the aids of the character at `index`: its aids,
 * the cap of the word, which takes the worst cap of its characters, and the
 * miss list. The list has no holes, so that the saved session reads it back.
 */
const withCharHint = (
  prev: TestState,
  index: number,
  change: (aid: CharHint) => CharHint,
): Pick<TestState, 'charHints' | 'gradeCap' | 'missedCharIndices'> => {
  const charHints = Array.from(
    { length: Math.max(prev.charHints.length, index + 1) },
    (_, i) => prev.charHints[i] ?? NO_CHAR_HINT,
  );
  const aid = change(charHints[index]);
  charHints[index] = aid;
  const cap = charCap(aid);
  return {
    charHints,
    gradeCap: worseGrade(prev.gradeCap, cap),
    missedCharIndices:
      cap === 'pass' ? prev.missedCharIndices : withMissedChar(prev.missedCharIndices, index),
  };
};

/** The state with the gloss hint of the character at `index` on the card. */
const withGlosses = (prev: TestState, index: number, text: string): Partial<TestState> => ({
  hint: text,
  showHint: true,
  hintShown: true,
  ...withCharHint(prev, index, (aid) => ({ ...aid, glosses: true })),
});

/** The gloss text of a character. A breakdown that does not load gives none. */
const glossesOf = (char: string): Promise<string | null> =>
  breakdownOf(char)
    .then(glossText)
    .catch(() => null);

/**
 * The state a question starts with that the question before it may have
 * changed: its hint, its reveal and its grade. Every step that moves to the
 * next question spreads it, so that no part of one reveal shows on the next
 * question for a render.
 */
const FRESH_QUESTION = {
  hint: null,
  hintSentence: null,
  showHint: false,
  showDisambiguator: false,
  disambiguatorShown: false,
  outcome: null,
  gradeClicked: null,
  missCount: 0,
  missedCharIndices: [] as number[],
  hintShown: false,
  charHints: [] as CharHint[],
  loadedGlosses: null,
  firstWrongAnswer: null,
  toneSyllables: null,
  toneTaps: [] as (Tone | null)[],
  toneWrong: [] as boolean[],
  answerSpoken: false,
  spokenSent: false,
  alternativesSent: [] as string[],
} as const;

/** The answer the current question asks for, as the matching reads it. */
const typedAnswer = (state: TestState): { answers: string[]; category: AnswerCategory } | null => {
  if (state.answerCategory === 'pinyin' && typeof state.answer === 'string') {
    // The spoken tones of sandhi are right too: 不 bu4 before a 4th tone is
    // bu2, and so on (see utils/toneSandhi.ts).
    return { answers: sandhiAnswers(state.answer, state.chosenCharacter), category: 'pinyin' };
  }
  if (state.answerCategory === 'meaning' && Array.isArray(state.answer)) {
    return { answers: state.answer, category: 'meaning' };
  }
  return null;
};

/** The pinyin hint: the first letter of each syllable, then blanks. */
const initialsOf = (answer: string): string =>
  answer
    .split(' ')
    .map((syllable) => syllable[0] + '__')
    .join(' ');

type QuestionShape = Pick<TestState, 'questionCategory' | 'answerCategory' | 'answer'>;

/**
 * The `PM` disambiguator: the initials, shown where the hint shows. Any other
 * direction shows its disambiguator on the card, so this is empty for it.
 */
const initialsDisambiguator = (question: QuestionShape) =>
  question.questionCategory === 'meaning' &&
  question.answerCategory === 'pinyin' &&
  typeof question.answer === 'string'
    ? { hint: initialsOf(question.answer), showHint: true }
    : {};

/** A log entry of an answer: trimmed, and cut to the length the review log keeps. */
const logged = (input: string): string =>
  Array.from(input.trim()).slice(0, MAX_LOGGED_ANSWER_LENGTH).join('');

/**
 * Clear the HanziWriter mount point.
 *
 * The three call sites used to swallow the error here, which hid a broken
 * HanziWriter mount. The DOM work is cheap, so the report is a warning.
 */
const clearCharacterTarget = (): void => {
  try {
    const el = document.getElementById('character-target-div');
    if (el) el.innerHTML = '';
  } catch (error) {
    reportError(error, { feature: 'hanzi-writer', level: 'warning' });
  }
};

export const useTestEngine = (props: Props) => {
  const [state, setState] = useState<TestState>(() => createInitialState(props));
  const stateRef = useRef(state);
  const applySpeechRef = useRef<(speech: string) => void>(() => {});
  const initializedRef = useRef(false);
  const missesBeforeHint = props.isDemo ? DEMO_MISSES_BEFORE_HINT : MISSES_BEFORE_HINT;

  // The learner's own words, as a source of alternative answers. The index is
  // rebuilt only when the collection changes, not on each question.
  const alternativeWords = props.collection ?? props.words;
  const alternativeIndex = useMemo(
    () => buildAlternativeIndex(alternativeWords, state.charSet),
    [alternativeWords, state.charSet],
  );

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const setStateMerged = useCallback((update: TestStateUpdate) => {
    setState((prev) => ({
      ...prev,
      ...(typeof update === 'function' ? update(prev) : update),
    }));
  }, []);

  const getState = useCallback(() => stateRef.current, []);

  // The step that moves the session on from a graded question, while the
  // component review holds it. It is a ref rather than state because Continue
  // must run exactly the step the grade decided, not one rebuilt from state.
  const pendingAdvanceRef = useRef<(() => void) | null>(null);

  /**
   * Run the step that ends a question, or hold it for the component review.
   *
   * `chars` empty and `hold` false is the path of a flashcard grade: the step
   * runs after `delay`, or at once when the delay is 0. A typed, spoken or
   * drawn answer passes `hold`, so that the learner reads the reveal, and a
   * missed character question hands its characters here. Either one waits for
   * Continue. See issue #335.
   */
  const holdOrAdvance = useCallback(
    (chars: string[], advance: () => void, delay: number, hold = false): void => {
      if (chars.length === 0 && !hold) {
        if (delay > 0) {
          setTimeout(advance, delay);
        } else {
          advance();
        }
        return;
      }
      pendingAdvanceRef.current = advance;
      setStateMerged((prevState) => ({
        componentReviewChars: chars,
        // A missed drawing opens the breakdown at once: it is the aid for
        // writing, and the learner was writing.
        showComponents:
          chars.length > 0 && prevState.answerCategory === 'character' && prevState.useHandwriting,
        awaitingContinue: true,
      }));
    },
    [setStateMerged],
  );

  const setInteraction = useCallback((): void => {
    setStateMerged({ interaction: true });
  }, [setStateMerged]);

  // --- Navigation ---

  const onHomeClicked = useCallback((): void => {
    props.history.push('/');
  }, [props.history]);

  const onClickAddWords = useCallback((): void => {
    props.history.push('/add-words');
  }, [props.history]);

  // --- Input handling ---

  // The test screen is locked to the window (useLockedScroll), so focusing the
  // field no longer scrolls the page to the prompt.
  const onFocusEntry = useCallback((e: React.FocusEvent<HTMLInputElement>): void => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const onInputChanged = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>): void => {
      const current = getState();
      current.recognition?.abort();
      setStateMerged({ answerInput: e.target.value, pauseAutoRecord: true });
    },
    [getState, setStateMerged],
  );

  // --- Speech ---

  const onListen = useCallback((): void => {
    const current = getState();
    ttsService.stopAll();
    current.recognition?.abort();

    const recognition = new window.webkitSpeechRecognition();

    if (current.answerCategory === 'pinyin') {
      recognition.lang = 'zh-CN';
    } else {
      recognition.lang = 'en';
    }
    setStateMerged({ recognition });
    let result: string | undefined;

    onFinalTranscript(recognition, (transcript) => {
      setStateMerged({ speechResult: true });
      result = transcript;
      applySpeechRef.current(transcript.toLowerCase());
    });

    recognition.addEventListener('end', () => {
      const latest = getState();
      setStateMerged({ listening: false, speechLoading: false, speechResult: false });
      if (!result && !latest.idkDisabled) {
        setStateMerged({ result: copy.test.status.heardNothing });
      }
    });

    recognition.addEventListener('audioend', () => {
      const latest = getState();
      if (!latest.speechResult) {
        setStateMerged({ result: '', speechLoading: true });
      } else {
        setStateMerged({ speechLoading: true });
      }
    });

    recognition.addEventListener('audiostart', () => {
      setStateMerged({ result: copy.test.status.listening, listening: true });
    });

    recognition.start();
  }, [getState, setStateMerged]);

  const onSpeak = useCallback(
    (
      word: string,
      auto = false,
      loading: 'synthLoading' | 'sentenceLoading' = 'synthLoading',
    ): void => {
      const current = getState();
      current.recognition?.abort();

      // Each play button shows only its own audio loading: the word's, or the
      // example sentence's.
      if (current.interaction) {
        setStateMerged({ [loading]: true });
      }

      ttsService.speak(word, {
        fallbackVoice: props.voice,
        fallbackLang: props.lang || 'zh-CN',
        onStart: () => {
          setStateMerged({ [loading]: false });
        },
        onEnd: () => {
          const latest = getState();
          if (auto && props.speechAvailable && answerQuizType(latest) === 'input') {
            onListen();
          }
        },
        onError: () => {
          setStateMerged({
            result: copy.test.status.audioFailed,
            showPinyin: true,
            [loading]: false,
          });
        },
      });
    },
    [getState, onListen, props.lang, props.speechAvailable, props.voice, setStateMerged],
  );

  // --- Grades ---

  /**
   * The grade of the current question, with how the learner got to it for the
   * review log. Returns null when there is no current question, which every
   * call site already guards against by other means.
   *
   * `revealed` is true when the grade came from "I don't know" or the
   * handwriting reveal. A flashcard has no misses, and only a typed answer
   * has a first wrong answer to keep.
   */
  const currentGrade = (
    state: TestState,
    result: DirectionResult,
    revealed = false,
  ): DirectionGrade | null => {
    if (!state.currentPair) return null;
    const word = state.testSet[parseInt(state.currentPair.index)];
    if (!word) return null;
    const mode = answerMode(state);
    return {
      wordId: word.id,
      direction: testLogic.directionOf(state.currentPair),
      result,
      toneErrors: state.toneErrorCount,
      mode,
      position: state.gradeList.length,
      ...(mode !== 'flashcard' ? { misses: state.missCount } : {}),
      hint: state.hintShown,
      ...(mode === 'handwriting'
        ? {
            outline: state.charHints.some((aid) => aid.outline),
            strokeHints: state.charHints.reduce((sum, aid) => sum + aid.strokes.length, 0),
          }
        : {}),
      revealed,
      ...(state.questionShownAt !== null ? { answerMs: Date.now() - state.questionShownAt } : {}),
      ...(mode === 'input' && state.firstWrongAnswer !== null
        ? { answer: state.firstWrongAnswer }
        : {}),
      ...(state.alternativesSent.length > 0 ? { alternatives: state.alternativesSent } : {}),
      disambiguator: state.disambiguatorShown,
      // A grade from a sent answer reads the answer it ended on; "I don't
      // know" reads whether an attempt from the tone picker was sent.
      ...(mode === 'input' && state.answerCategory === 'pinyin'
        ? { spoken: revealed ? state.spokenSent : state.answerSpoken }
        : {}),
    };
  };

  // --- Score sending ---

  const onSendResults = useCallback(
    (testResults: WordDirectionResults[]): void => {
      if (props.isDemo) return;
      props.onFinishTest?.(testResults);
    },
    [props.isDemo, props.onFinishTest],
  );

  // --- Test flow ---

  /**
   * Close the session and submit what it graded.
   *
   * `lastGrade` is the grade of the question that emptied the queue. A grade is
   * written with setStateMerged, and `getState` reads a ref that React updates
   * after the render, so the last one is not in state yet when a caller
   * finishes in the same tick. A caller that already waited passes it again,
   * and the check below drops the duplicate. It also compares positions,
   * because "Count as known" replaces the grade object in the list.
   */
  const onFinishTest = useCallback(
    (lastGrade?: DirectionGrade | null): void => {
      const current = getState();
      const gradeList =
        lastGrade &&
        !current.gradeList.some(
          (grade) =>
            grade === lastGrade ||
            (lastGrade.position !== undefined && grade.position === lastGrade.position),
        )
          ? current.gradeList.concat(lastGrade)
          : current.gradeList;
      const answerInput = document.getElementById('answer-input');

      if (answerInput !== null) {
        (answerInput as HTMLInputElement).blur();
      }

      // The grades of each word, by word id. A word the session did not reach —
      // the queue can only run out at the end, so this is the empty case — has no
      // entry, and nothing is written for it.
      const gradesByWord = new Map<number, DirectionGrade[]>();
      for (const grade of gradeList) {
        const graded = gradesByWord.get(grade.wordId);
        if (graded) graded.push(grade);
        else gradesByWord.set(grade.wordId, [grade]);
      }

      const wordScores: WordScore[] = [];
      const sendResults: WordDirectionResults[] = [];
      current.testSet.forEach((word) => {
        const graded = gradesByWord.get(word.id) ?? [];

        const directions: Partial<Record<Direction, DirectionResult>> = {};
        const toneErrors: Partial<Record<Direction, number>> = {};
        const details: Partial<Record<Direction, GradeDetail>> = {};
        for (const grade of graded) {
          directions[grade.direction] = grade.result;
          if (grade.toneErrors > 0) toneErrors[grade.direction] = grade.toneErrors;
          // A grade from a session saved before the review log has no detail.
          const detail = gradeDetailOf(grade);
          if (Object.keys(detail).length > 0) details[grade.direction] = detail;
          // One summary row per question, which is one direction of one word.
          wordScores.push({
            char: word[current.charSet],
            direction: grade.direction,
            result: grade.result,
          });
        }

        if (graded.length === 0) return;
        sendResults.push({
          word_id: word.id,
          directions,
          toneErrors,
          ...(Object.keys(details).length > 0 ? { details } : {}),
        });
      });

      if (!props.isDemo && !props.practiceMode) {
        onSendResults(sendResults);
      }

      // A session ends when its cards end. The sentence tasks are tabs of
      // their own (#489).
      setStateMerged({ testFinished: true, scoreList: wordScores });
      if (!props.isDemo) props.onVocabComplete?.(wordScores);
    },
    [
      getState,
      onSendResults,
      props.isDemo,
      props.practiceMode,
      props.onVocabComplete,
      setStateMerged,
    ],
  );

  /**
   * End the current question with a grade and move to the next one.
   *
   * `grade` is what the learner reported in flashcard mode, held to the cap of
   * the question, so a hint never reports a `pass`. Every other answer mode
   * reads the cap, which is `pass` until a wrong attempt, a hint, the outline
   * or the stroke highlight drops it.
   */
  const onCorrectAnswer = useCallback(
    (grade?: DirectionResult): void => {
      const current = getState();
      const result = grade && grade !== 'pass' ? grade : current.gradeCap;
      const recorded = currentGrade(current, result);

      setStateMerged((prevState) => ({
        // A typed answer that follows a wrong one is still correct, and the
        // feedback line says so. The amber marker beside the question is what
        // reports the lapse. Only the flashcard button reports itself here.
        result: grade && result === 'lapse' ? copy.test.status.nearly : copy.test.status.correct,
        outcome: result,
        idkDisabled: true,
        submitDisabled: true,
        showHint: false,
        hint: null,
        // Flashcard grading: mark the button pressed however it was triggered.
        gradeClicked: prevState.showAnswer ? result : null,
        gradeList: recorded ? prevState.gradeList.concat(recorded) : prevState.gradeList,
      }));
      if (current.useSoundEffects) {
        beep.play();
      }
      const pairIndex = current.queue.indexOf(current.currentPair!);
      const remainingQueue = current.queue.filter((_, index) => index !== pairIndex);

      if (pairIndex !== -1) {
        setStateMerged({ queue: remainingQueue });
      }
      // A question the learner missed offers its components before the session
      // moves on, so the reveal waits for Continue rather than a timer. So does
      // every answer but a flashcard grade: the learner pressed that button,
      // and has read the reveal already.
      const review = componentsToReview(current, result);
      const hold = !current.showAnswer;

      if (remainingQueue.length !== 0) {
        const newQuestion = testLogic.assignQA(current.testSet, remainingQueue, current.charSet);
        holdOrAdvance(
          review,
          () => {
            setStateMerged((prevState) => ({
              currentPair: newQuestion.pair,
              answer: newQuestion.answer,
              answerCategory: newQuestion.answerCategory,
              question: newQuestion.question,
              questionCategory: newQuestion.questionCategory,
              chosenCharacter: newQuestion.chosenCharacter,
              ...FRESH_QUESTION,
              result: '',
              answerInput: '',
              qNum: prevState.qNum + 1,
              idkDisabled: false,
              submitDisabled: false,
              showAnswer: false,
              gradeCap: 'pass',
              toneErrorCount: 0,
            }));
          },
          1000,
          hold,
        );
      } else {
        holdOrAdvance(
          review,
          () => {
            onFinishTest(recorded);
            setStateMerged({ result: copy.test.status.finished });
          },
          0,
        );
      }
    },
    [getState, holdOrAdvance, setStateMerged, onFinishTest],
  );

  /** The flashcard grade for a question the learner nearly knew. */
  const onNearlyKnew = useCallback((): void => {
    onCorrectAnswer('lapse');
  }, [onCorrectAnswer]);

  /**
   * Whether the input answers the asked word, another word that fits the
   * question shown, or neither. The asked word is matched first, so its own
   * answer is never an alternative. The alternatives come from the learner's
   * words and from the dictionary call at the start of the session.
   */
  const checkAnswer = useCallback(
    (input: string): 'asked' | 'alternative' | 'wrong' => {
      const current = getState();
      const expected = typedAnswer(current);
      if (!expected) return 'wrong';
      if (answerMatches(input, expected.answers, expected.category)) return 'asked';

      if (!current.currentPair || current.question === null) return 'wrong';
      const direction = testLogic.directionOf(current.currentPair);
      const alternatives = ownWordAlternatives(
        alternativeIndex,
        direction,
        current.question,
      ).concat(current.alternatives?.[questionKey(direction, current.question)] ?? []);
      return answerMatches(input, alternatives, expected.category) ? 'alternative' : 'wrong';
    },
    [alternativeIndex, getState],
  );

  // The submission path for every attempt the learner sends. On a wrong answer
  // the input is left untouched so the user can edit and resubmit it, and the
  // question is capped at a lapse however many attempts follow.
  const submitAnswer = useCallback(
    (input: string): void => {
      const current = getState();
      const match = checkAnswer(input);
      if (match === 'asked') {
        onCorrectAnswer();
      } else if (match === 'alternative') {
        // Not wrong and not right: the grade, the misses and the tone errors
        // stay as they are, and the learner answers again. The disambiguator
        // shows at once and costs nothing. In `PM` it is the initials, which
        // show where the hint shows. See issues #348 and #396.
        setStateMerged((prevState) => ({
          result: copy.test.status.otherWord,
          spokenSent: prevState.spokenSent || prevState.answerSpoken,
          alternativesSent: prevState.alternativesSent.concat(logged(input)),
          showDisambiguator: true,
          disambiguatorShown: true,
          ...initialsDisambiguator(prevState),
        }));
        if (
          current.useAutoRecord &&
          !current.pauseAutoRecord &&
          props.speechAvailable &&
          answerQuizType(current) === 'input'
        ) {
          onListen();
        }
      } else {
        if (current.useSoundEffects) {
          fail.play();
        }
        let resultString: string = copy.test.status.tryAgain;
        let toneError = false;

        if (current.answerCategory === 'pinyin' && typeof current.answer === 'string') {
          const cleanAnswer = normaliseAnswer(current.answer, 'pinyin');
          const cleanInput = normaliseAnswer(input, 'pinyin');

          if (testLogic.toneChecker(cleanInput, cleanAnswer)) {
            resultString = copy.test.status.tones;
            toneError = true;
          }
        }

        setStateMerged((prevState) => ({
          result: resultString,
          showHint: false,
          hint: null,
          gradeCap: 'lapse',
          toneErrorCount: prevState.toneErrorCount + (toneError ? 1 : 0),
          missCount: prevState.missCount + 1,
          firstWrongAnswer: prevState.firstWrongAnswer ?? logged(input),
          spokenSent: prevState.spokenSent || prevState.answerSpoken,
          // The tone picker marks the syllables of this attempt, and keeps the
          // taps, so the learner taps only those again.
          toneWrong:
            toneError && prevState.toneSyllables && typeof prevState.answer === 'string'
              ? checkTones(input, prevState.answer).map(({ wrongTone }) => wrongTone)
              : [],
        }));
        if (
          current.useAutoRecord &&
          !current.pauseAutoRecord &&
          props.speechAvailable &&
          answerQuizType(current) === 'input'
        ) {
          onListen();
        }
      }

      current.recognition?.abort();
    },
    [checkAnswer, getState, onCorrectAnswer, onListen, props.speechAvailable, setStateMerged],
  );

  const onSubmitAnswer = useCallback((): void => {
    submitAnswer(getState().answerInput);
  }, [getState, submitAnswer]);

  /**
   * Put a transcript in front of the learner, and send nothing.
   *
   * The transcript is a measure of the recognizer, so it is not an attempt. The
   * learner reads it and sends it with the Submit button or the Enter key. See
   * docs/adr/0007-grade-the-first-attempt.md.
   *
   * A pinyin transcript goes into the tone picker, without tones: the
   * recognizer hears characters, and the tones of their dictionary pinyin are
   * not the learner's. The learner taps each tone (#630). Another transcript
   * goes into the answer input.
   */
  const applySpeech = useCallback(
    (speech: string): void => {
      const current = getState();
      // A transcript that lands after the question is graded would write over
      // the reveal, since it clears the result line. The attempt is over by
      // then, so the transcript is dropped rather than shown.
      if (current.submitDisabled) return;

      if (current.answerCategory === 'pinyin') {
        const syllables = heardSyllables(speech);
        if (syllables.length === 0) {
          setStateMerged({ result: copy.test.status.heardNothing });
          return;
        }
        setStateMerged({
          toneSyllables: syllables,
          toneTaps: syllables.map(() => null),
          toneWrong: [],
          answerSpoken: true,
          answerInput: '',
          result: '',
        });
        return;
      }

      setStateMerged({ answerInput: speech, result: '' });
    },
    [getState, setStateMerged],
  );

  /**
   * Set the tone of one syllable of the tone picker. The answer input holds
   * the answer only once each syllable has a tone, so Submit waits for that.
   */
  const onTapTone = useCallback(
    (index: number, tone: Tone): void => {
      const current = getState();
      if (!current.toneSyllables || current.submitDisabled) return;
      current.recognition?.abort();
      const taps = current.toneTaps.map((tap, i) => (i === index ? tone : tap));
      setStateMerged({
        toneTaps: taps,
        answerInput: toneAnswer(current.toneSyllables, taps),
        pauseAutoRecord: true,
      });
    },
    [getState, setStateMerged],
  );

  /**
   * Correct the letters of one heard syllable, so a misheard syllable does
   * not send the learner to the keyboard. The taps stay, and a syllable that
   * was split off has no tone. An edit that would leave no syllable is
   * dropped. The marks of the last "Incorrect tones" stay only while each
   * syllable keeps its place.
   */
  const onEditSyllable = useCallback(
    (index: number, text: string): void => {
      const current = getState();
      if (!current.toneSyllables || current.submitDisabled) return;
      const edited = editSyllable(current.toneSyllables, current.toneTaps, index, text);
      if (edited.syllables.length === 0) return;
      current.recognition?.abort();
      const samePlaces = edited.syllables.length === current.toneSyllables.length;
      setStateMerged({
        toneSyllables: edited.syllables,
        toneTaps: edited.taps,
        toneWrong: samePlaces
          ? current.toneWrong.map((wrong, i) => (i === index ? false : wrong))
          : [],
        answerInput: toneAnswer(edited.syllables, edited.taps),
        pauseAutoRecord: true,
      });
    },
    [getState, setStateMerged],
  );

  /**
   * Leave the tone picker for the answer input. The syllables go into it,
   * each with the tone tapped on it, and the question goes on as typed.
   */
  const onUseKeyboard = useCallback((): void => {
    const current = getState();
    if (!current.toneSyllables) return;
    current.recognition?.abort();
    setStateMerged({
      answerInput: tonedText(current.toneSyllables, current.toneTaps),
      toneSyllables: null,
      toneTaps: [],
      toneWrong: [],
      pauseAutoRecord: true,
    });
  }, [getState, setStateMerged]);

  useEffect(() => {
    applySpeechRef.current = applySpeech;
  }, [applySpeech]);

  // --- Hanzi Writer ---

  /**
   * Load the gloss text of the character at `index` of the current drawn
   * answer. `press` is a press of the Hint button that waits for it: the
   * glosses then show, and cap the character at a lapse. A character with no
   * glosses costs nothing, and the button moves on to the outline. A late
   * answer, after the learner moved on, changes nothing.
   */
  const betweenCharsRef = useRef(false);

  const loadGlosses = useCallback(
    (char: string, index: number, press = false): void => {
      const asked = getState().currentPair;
      if (press) setStateMerged({ hintLoading: true });
      glossesOf(char).then((text) => {
        const current = getState();
        if (
          current.currentPair !== asked ||
          current.writingIndex !== index ||
          current.outcome !== null
        ) {
          if (press) setStateMerged({ hintLoading: false });
          return;
        }
        setStateMerged((prevState) => ({
          loadedGlosses: { index, text },
          ...(press ? { hintLoading: false } : {}),
          ...(press && text !== null ? { ...withGlosses(prevState, index, text), result: '' } : {}),
        }));
      });
    },
    [getState, setStateMerged],
  );

  const quizWriter = useCallback(
    (writer: HanziWriterInstance, char: string, index: number): void => {
      writer.quiz({
        // The stroke highlight appears after this many misses on one stroke,
        // so this is the point where the app helps and the character stops
        // being a pass. One highlight caps it at a lapse, and two or more
        // grade it a fail. A word of more than one character keeps the cap
        // across its characters, which gives the word the worst grade of them.
        onMistake: (strokeData) => {
          // onComplete moves `index` on, so read it now, not in the update.
          const missedIndex = index;
          setStateMerged((prevState) => ({
            missCount: prevState.missCount + 1,
            // Hanzi Writer shows the highlight here by itself. The learner did
            // not ask for it, so it is no hint: `strokeHints` records it.
            ...(strokeData.mistakesOnStroke >= missesBeforeHint
              ? withCharHint(prevState, missedIndex, (aid) =>
                  aid.strokes.includes(strokeData.strokeNum)
                    ? aid
                    : { ...aid, strokes: aid.strokes.concat(strokeData.strokeNum) },
                )
              : {}),
          }));
        },
        onComplete: () => {
          index++;
          // The writer moves to the next character after a pause. Until then
          // it holds the drawn one, so a hint has no character to act on.
          betweenCharsRef.current = true;
          // Each character has its own hint steps, so the glosses of the last
          // one leave the card.
          setStateMerged({ writingIndex: index, showHint: false, hint: null });
          if (index < char.length) {
            loadGlosses(char[index], index);
            setTimeout(() => {
              betweenCharsRef.current = false;
              updateHanziWriterQuiz(writer, char, index);
            }, 1000);
          } else {
            setStateMerged((prevState) => ({
              drawnCharacters: prevState.drawnCharacters.concat(char),
            }));
            // The drawn character stays in the box for the reveal. The next
            // question clears it when it mounts its own writer.
            setTimeout(() => {
              onCorrectAnswer();
            }, 1000);
          }
        },
      });
    },
    [loadGlosses, missesBeforeHint, onCorrectAnswer, setStateMerged],
  );

  const updateHanziWriterQuiz = (
    writer: HanziWriterInstance,
    char: string,
    index: number,
  ): void => {
    writer.setCharacter(char[index]);
    quizWriter(writer, char, index);
  };

  const setHanziWriter = useCallback(
    (char: string): void => {
      const index = 0;
      const flashChar = false;

      clearCharacterTarget();
      betweenCharsRef.current = false;

      const writer = window.HanziWriter.create('character-target-div', char[index], {
        width: WRITER_SIZE,
        height: WRITER_SIZE,
        padding: 24,
        showOutline: false,
        showCharacter: flashChar,
        showHintAfterMisses: missesBeforeHint,
        delayBetweenStrokes: 10,
        strokeAnimationSpeed: 1,
        strokeColor: colors.text,
        drawingColor: colors.text,
        outlineColor: colors.outline,
        charDataLoader: loadCharData,
        onLoadCharDataError: onCharDataError,
      });

      setStateMerged({ writer, writingIndex: 0, loadedGlosses: null });
      // The label of the Hint button reads the glosses, so they load now.
      loadGlosses(char[index], index);
      quizWriter(writer, char, index);
    },
    [loadGlosses, missesBeforeHint, quizWriter, setStateMerged],
  );

  const updateHanziWriterAnimate = (
    writer: HanziWriterInstance,
    char: string,
    index: number,
  ): void => {
    writer.setCharacter(char[index]);
    animateWriter(writer, char, index);
  };

  const animateWriter = useCallback(
    (writer: HanziWriterInstance, char: string, index: number): void => {
      writer.animateCharacter().then(() => {
        index++;
        if (index < char.length) {
          updateHanziWriterAnimate(writer, char, index);
        } else {
          clearCharacterTarget();
          const latest = getState();
          // The reveal ran, so the question is a fail whatever the cap holds.
          const grade = currentGrade(latest, 'fail', true);
          setStateMerged((prevState) => ({
            gradeList: grade ? prevState.gradeList.concat(grade) : prevState.gradeList,
          }));

          // A revealed direction is answered, so it leaves the queue: the queue
          // is read in order now, and leaving it in would ask it forever.
          const remainingQueue = latest.queue.filter((pair) => pair !== latest.currentPair);
          setStateMerged({ queue: remainingQueue });

          // The reveal is a fail of a character the learner was writing, so the
          // components are offered before the next question.
          const review = componentsToReview(latest, 'fail');

          if (remainingQueue.length === 0) {
            holdOrAdvance(
              review,
              () => {
                onFinishTest(grade);
                setStateMerged({ result: copy.test.status.finished });
              },
              0,
              true,
            );
            return;
          }

          const newQuestion = testLogic.assignQA(latest.testSet, remainingQueue, latest.charSet);

          holdOrAdvance(
            review,
            () => {
              setStateMerged((prevState) => ({
                ...FRESH_QUESTION,
                currentPair: newQuestion.pair,
                answer: newQuestion.answer,
                answerCategory: newQuestion.answerCategory,
                question: newQuestion.question,
                questionCategory: newQuestion.questionCategory,
                chosenCharacter: newQuestion.chosenCharacter,
                idkDisabled: false,
                result: '',
                answerInput: '',
                // The question just left the queue, so it cannot be the next one.
                redoChar: false,
                qNum: prevState.qNum + 1,
                gradeCap: 'pass',
                toneErrorCount: 0,
              }));
            },
            0,
            true,
          );
        }
      });
    },
    [getState, holdOrAdvance, onFinishTest, setStateMerged],
  );

  const onIdkChar = useCallback(
    (writer: HanziWriterInstance, char: string): void => {
      setStateMerged({
        idkDisabled: true,
        result: copy.test.status.notKnown,
        outcome: 'fail',
        showHint: false,
        hint: null,
      });
      writer.cancelQuiz();
      const index = 0;
      writer.setCharacter(char[index]);
      animateWriter(writer, char, index);
    },
    [animateWriter, setStateMerged],
  );

  // --- I Don't Know ---

  const onIDontKnow = useCallback((): void => {
    const current = getState();
    current.recognition?.abort();
    ttsService.stopAll();

    const charDivExists = current.answerCategory === 'character' && current.useHandwriting;
    if (charDivExists && current.writer && typeof current.answer === 'string') {
      onIdkChar(current.writer, current.answer);
      return;
    }

    // A flashcard turned over and graded a fail is a self-grade. Every other
    // path here shows the answer the learner did not give.
    const grade = currentGrade(current, 'fail', !current.showAnswer);

    setStateMerged((prevState) => ({
      gradeList: grade ? prevState.gradeList.concat(grade) : prevState.gradeList,
      idkDisabled: true,
      submitDisabled: true,
      // The card shows the answer, so the feedback line reports the grade.
      result: copy.test.status.notKnown,
      outcome: 'fail',
      showHint: false,
      hint: null,
      gradeClicked: prevState.showAnswer ? 'fail' : null,
    }));

    // As above: the direction was revealed, so it leaves the queue.
    const remainingQueue = current.queue.filter((pair) => pair !== current.currentPair);
    setStateMerged({ queue: remainingQueue });

    // The question was revealed, so it is a fail: a character question offers
    // its components. Any reveal but a flashcard grade waits for Continue, so
    // that the learner reads the answer; a flashcard grade has the timer below.
    const review = componentsToReview(current, 'fail');
    const hold = !current.showAnswer;

    if (remainingQueue.length === 0) {
      // Let the reveal stand for a moment before the summary replaces it.
      holdOrAdvance(
        review,
        () => {
          onFinishTest(grade);
          setStateMerged({ result: copy.test.status.finished });
        },
        2000,
        hold,
      );
      return;
    }

    const newQuestion = testLogic.assignQA(current.testSet, remainingQueue, current.charSet);

    holdOrAdvance(
      review,
      () => {
        setStateMerged((prevState) => ({
          ...FRESH_QUESTION,
          currentPair: newQuestion.pair,
          answer: newQuestion.answer,
          answerCategory: newQuestion.answerCategory,
          question: newQuestion.question,
          questionCategory: newQuestion.questionCategory,
          chosenCharacter: newQuestion.chosenCharacter,
          idkDisabled: false,
          result: '',
          answerInput: '',
          qNum: prevState.qNum + 1,
          submitDisabled: false,
          hintLoading: false,
          showAnswer: false,
          gradeCap: 'pass',
          toneErrorCount: 0,
        }));
      },
      2000,
      hold,
    );
  }, [getState, holdOrAdvance, onFinishTest, onIdkChar, setStateMerged]);

  // --- Key press (input submit) ---

  // A wrong answer stays in the input for editing; correct answers are cleared
  // when the next question loads.
  const onKeyPress = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>): void => {
      const current = getState();
      if (e.key !== 'Enter' || current.submitDisabled || current.answerInput === '') {
        return;
      }
      onSubmitAnswer();
    },
    [getState, onSubmitAnswer],
  );

  // --- Hints ---

  const showSentenceHint = useCallback(
    (word: string): void => {
      setStateMerged({ hintLoading: true });
      // The question can move on while the sentence loads, to the same word
      // in another direction. Drop a late answer, so that a hint never lands
      // on, or caps, another question.
      const asked = getState().currentPair;
      const moved = (current: TestState) =>
        current.chosenCharacter !== word || current.currentPair !== asked;
      getHintSentence(word)
        .then((sentence) => {
          const current = getState();
          if (moved(current)) {
            setStateMerged({ hintLoading: false });
            return;
          }
          if (!sentence) {
            setStateMerged({ result: copy.test.status.noSentence, hintLoading: false });
            return;
          }
          // Only a sentence on screen caps the question: a hint that does
          // not load costs nothing.
          setStateMerged({
            hint: pinyin(sentence.chinese, { toneType: 'num' }),
            hintSentence: current.useSound ? sentence.chinese : null,
            showHint: true,
            gradeCap: 'lapse',
            hintShown: true,
            hintLoading: false,
            result: '',
          });
          if (current.useSound) {
            onSpeak(sentence.chinese, false, 'sentenceLoading');
          }
        })
        .catch(() => {
          if (moved(getState())) {
            setStateMerged({ hintLoading: false });
            return;
          }
          setStateMerged({ result: copy.test.status.hintFailed, hintLoading: false });
        });
    },
    [getState, onSpeak, setStateMerged],
  );

  /**
   * The next step of the hint of a drawn character: the glosses of its parts,
   * then the outline. The glosses cap the character at a lapse. The outline
   * is a reveal, so it grades the character a fail, and a later press flashes
   * it again at no extra cost. See
   * docs/adr/0022-the-character-outline-is-a-reveal.md.
   */
  const charHint = useCallback(
    (current: TestState, writer: HanziWriterInstance): void => {
      const index = current.writingIndex;
      const char = typeof current.answer === 'string' ? current.answer[index] : undefined;
      if (!char || betweenCharsRef.current) return;

      if (nextCharHintStep(current) === 'glosses') {
        const known = current.loadedGlosses?.index === index ? current.loadedGlosses.text : null;
        if (known !== null) {
          setStateMerged((prevState) => withGlosses(prevState, index, known));
        } else {
          loadGlosses(char, index, true);
        }
        return;
      }

      // A writer whose stroke data failed to load throws here, and has no
      // outline to show. The load failure is already reported.
      try {
        writer.showOutline();
      } catch {
        return;
      }
      setStateMerged((prevState) =>
        withCharHint(prevState, index, (aid) => ({ ...aid, outline: true })),
      );
      setTimeout(() => {
        writer.hideOutline();
      }, 1000);
    },
    [loadGlosses, setStateMerged],
  );

  /**
   * Show the hint of the current question, or hide it. A hint gives one step of
   * the answer, so it caps the question at a lapse, once however many presses
   * follow. See docs/adr/0018-a-hint-caps-the-grade.md. A drawn character has
   * two steps instead, and no hide: see `charHint`.
   */
  const onHint = useCallback((): void => {
    const current = getState();
    // A graded question has its answer on the card, and a hint there would
    // sit beside it. The `h` key reaches here as well as the button.
    if (current.hintLoading || current.idkDisabled) {
      return;
    }
    if (current.answerCategory === 'character') {
      if (current.writer) charHint(current, current.writer);
      return;
    }
    if (current.showHint) {
      setStateMerged({ showHint: false, hint: null, hintSentence: null });
      return;
    }

    if (current.answerCategory === 'pinyin' && typeof current.answer === 'string') {
      // In `PM` the initials are also the disambiguator, and once it shows,
      // they cost nothing.
      const hint = initialsOf(current.answer);
      setStateMerged(
        current.showDisambiguator && current.questionCategory === 'meaning'
          ? { hint, showHint: true }
          : { hint, showHint: true, gradeCap: 'lapse', hintShown: true },
      );
    } else if (current.answerCategory === 'meaning' && current.chosenCharacter) {
      showSentenceHint(current.chosenCharacter);
    }
  }, [charHint, getState, setStateMerged, showSentenceHint]);

  const onPlayHintSentence = useCallback((): void => {
    const sentence = getState().hintSentence;
    if (sentence) onSpeak(sentence, false, 'sentenceLoading');
  }, [getState, onSpeak]);

  const onShowAnswer = useCallback((): void => {
    const current = getState();
    if (current.submitDisabled) return;
    setStateMerged({ result: '', showAnswer: true, showHint: false, hint: null });
  }, [getState, setStateMerged]);

  /** Expand or collapse the component breakdown offered after a miss. */
  const onToggleComponents = useCallback((): void => {
    setStateMerged((prevState) => ({ showComponents: !prevState.showComponents }));
  }, [setStateMerged]);

  /** Leave the reveal and run the step the grade held back. */
  const onContinue = useCallback((): void => {
    const advance = pendingAdvanceRef.current;
    pendingAdvanceRef.current = null;
    setStateMerged({ componentReviewChars: [], showComponents: false, awaitingContinue: false });
    advance?.();
  }, [setStateMerged]);

  /**
   * Change the stroke-check lapse or fail of the current drawn character to a
   * pass. The grade keeps its misses and records the override, so the review
   * log can tell it from a pass the learner drew. It is one-way. See issues
   * #475 and #631.
   */
  const onCountAsKnown = useCallback((): void => {
    setStateMerged((prevState) => {
      const last = prevState.gradeList[prevState.gradeList.length - 1];
      if (!canCountAsKnown(prevState) || last?.result === 'pass') return {};
      return {
        gradeList: prevState.gradeList
          .slice(0, -1)
          .concat({ ...last, result: 'pass', overridden: true }),
        outcome: 'pass',
        gradeCap: 'pass',
      };
    });
  }, [setStateMerged]);

  const onToggleShowPinyin = useCallback((): void => {
    const current = getState();
    if (current.questionCategory === 'pinyin') {
      setStateMerged((prevState) => ({
        showQuestionPinyin: !prevState.showQuestionPinyin,
      }));
    }
  }, [getState, setStateMerged]);

  /** Put the disambiguator on the card, or take it off. It never changes the grade. */
  const onToggleDisambiguator = useCallback((): void => {
    setStateMerged((prevState) => ({
      showDisambiguator: !prevState.showDisambiguator,
      disambiguatorShown: prevState.disambiguatorShown || !prevState.showDisambiguator,
    }));
  }, [setStateMerged]);

  // --- Initialization ---

  /**
   * Ask the dictionary for the alternative answers of the session, once, as it
   * starts. Each question value is sent once. A failed call, offline say, leaves
   * the learner's own words as the only source, and a question answered before
   * the call returns has only those too.
   */
  const loadAlternatives = useCallback(
    (words: Word[], queue: QueuePair[], charSet: 'simp' | 'trad'): void => {
      const questions = new Map<
        string,
        { direction: AlternativeDirection; value: string | string[] }
      >();
      for (const pair of queue) {
        const direction = testLogic.directionOf(pair);
        if (!takesAlternatives(direction)) continue;
        const { question } = testLogic.assignQA(words, [pair], charSet);
        const key = questionKey(direction, question);
        if (!questions.has(key)) questions.set(key, { direction, value: question });
      }
      if (questions.size === 0) return;

      const keys = Array.from(questions.keys());
      fetchAlternatives(charSet, Array.from(questions.values()))
        .then((answers) => {
          const alternatives: RemoteAlternatives = {};
          keys.forEach((key, i) => {
            if (answers[i]?.length) alternatives[key] = answers[i];
          });
          setStateMerged({ alternatives });
        })
        .catch((error) => {
          reportError(error, { feature: 'alternative-answers', level: 'warning' });
        });
    },
    [setStateMerged],
  );

  const onInitialiseTestSet = useCallback(
    (useHandwriting: boolean): void => {
      const current = getState();
      // TestWords plans the session, because the Learn step has to teach the
      // new words the queue asks. The fallback covers the demo and the unit
      // tests, which render the engine without a container.
      const plan =
        props.plan ??
        testLogic.planSession(props.words, {
          ...testLogic.readSessionSettings(Boolean(props.isDemo)),
          includeHandwriting: useHandwriting,
          practiceMode: Boolean(props.practiceMode),
        });
      // A resumed session asks what is left of the queue it saved, and the
      // plan above is the plan that queue was built from, so its indexes still
      // point at the right words. See issue #305.
      const queue = props.resume?.queue ?? plan.queue;

      if (queue.length === 0) {
        // Reachable when every candidate's only due direction is one the
        // session does not ask — handwriting switched off, say. Go straight to
        // the summary rather than showing a question that does not exist. This
        // submits nothing, so no schedule moves and no streak is recorded.
        setStateMerged({
          testSet: plan.words,
          queue,
          initialQueueLength: 0,
          scoreList: [],
          testFinished: true,
        });
        return;
      }

      if (!props.isDemo && !props.resume?.alternatives) {
        loadAlternatives(plan.words, queue, current.charSet);
      }

      const initialVals = testLogic.assignQA(plan.words, queue, current.charSet);
      const resumed = props.resume?.current;
      const head =
        resumed &&
        resumed.pair.index === initialVals.pair.index &&
        resumed.pair.aCategory === initialVals.pair.aCategory &&
        resumed.pair.qCategory === initialVals.pair.qCategory
          ? resumed
          : null;
      setStateMerged((prevState) => ({
        testSet: plan.words,
        queue: queue,
        currentPair: initialVals.pair,
        answer: initialVals.answer,
        answerCategory: initialVals.answerCategory,
        question: initialVals.question,
        questionCategory: initialVals.questionCategory,
        chosenCharacter: initialVals.chosenCharacter,
        // A resumed session keeps the length it started with, so the bar
        // measures the whole session rather than the part that is left.
        initialQueueLength: props.resume?.initialQueueLength ?? queue.length,
        gradeList: props.resume?.gradeList ?? prevState.gradeList,
        // The question at the head goes on as the learner left it, so a
        // reload neither undoes a hint nor gives a free one.
        ...(head
          ? {
              ...head.aids,
              ...(head.aids.showDisambiguator ? initialsDisambiguator(initialVals) : {}),
            }
          : {}),
        showErrorMessage: false,
        qNum: prevState.qNum + 1,
      }));
    },
    [
      getState,
      loadAlternatives,
      props.isDemo,
      props.plan,
      props.practiceMode,
      props.resume,
      props.words,
      setStateMerged,
    ],
  );

  const initialiseSettings = useCallback((): void => {
    const useSound =
      props.synthAvailable &&
      (!(localStorage.getItem('useSound') === 'false') || Boolean(props.isDemo));
    const useSoundEffects =
      !(localStorage.getItem('useSoundEffects') === 'false') || Boolean(props.isDemo);
    const useHandwriting =
      !(localStorage.getItem('useHandwriting') === 'false') || Boolean(props.isDemo);

    const meaningQuizType: QuizType = props.isDemo ? 'flashcard' : getQuizType('meaning');
    const pinyinQuizType: QuizType = props.isDemo ? 'input' : getQuizType('pinyin');
    const useAutoRecord = localStorage.getItem('useAutoRecord') === 'true' && !props.isDemo;

    setStateMerged({
      useSound,
      useSoundEffects,
      useHandwriting,
      meaningQuizType,
      pinyinQuizType,
      useAutoRecord,
    });

    onInitialiseTestSet(useHandwriting);
  }, [
    onInitialiseTestSet,
    props.isDemo,
    props.speechAvailable,
    props.synthAvailable,
    setStateMerged,
  ]);

  // --- Keyboard shortcuts ---

  const continueArmedRef = useRef(false);
  const onKeyDown = useCallback(
    (event: KeyboardEvent): void => {
      if (event.key === 'Enter' || event.key === ' ') {
        continueArmedRef.current = getState().awaitingContinue;
      }
    },
    [getState],
  );

  const onKeyUp = useCallback(
    (event: KeyboardEvent): void => {
      const current = getState();
      const sourceElement = (event.target as HTMLElement).tagName.toLowerCase();

      // A held reveal is a question that is already graded, so the shortcuts
      // of a live question do nothing: Enter or space continues. The key must
      // also have gone down on the reveal, because the Enter that sent the
      // answer comes back up after the reveal is on screen. A button handles
      // its own Enter and space.
      if (current.awaitingContinue) {
        const armed = continueArmedRef.current;
        continueArmedRef.current = false;
        if ((event.key === 'Enter' || event.key === ' ') && armed && sourceElement !== 'button') {
          event.preventDefault();
          onContinue();
        }
        return;
      }

      const currentQuizType = answerQuizType(current);
      const micAvailable =
        props.speechAvailable &&
        currentQuizType === 'input' &&
        !current.listening &&
        !current.testFinished;

      const speakerAvailable =
        current.useSound &&
        current.questionCategory === 'pinyin' &&
        !current.testFinished &&
        !current.listening;

      if (event.ctrlKey && event.key === 'i') {
        if (!current.idkDisabled) {
          onIDontKnow();
        }
      }

      if (event.key === ' ') {
        if (current.testFinished) {
          // Transitions are now handled by callbacks; ignore spacebar here
        } else if (sourceElement !== 'input') {
          event.preventDefault();
          (event.target as HTMLElement).blur();
          if (currentQuizType === 'flashcard') {
            onShowAnswer();
          } else if (micAvailable && current.answerCategory === 'pinyin') {
            onListen();
          } else if (speakerAvailable && current.chosenCharacter) {
            onSpeak(current.chosenCharacter);
          }
        }
      }

      if (event.ctrlKey && event.key === 'm') {
        if (micAvailable) {
          onListen();
        }
      }

      if (event.ctrlKey && event.key === 'q') {
        if (speakerAvailable && current.chosenCharacter) {
          onSpeak(current.chosenCharacter);
        }
      }

      if (event.ctrlKey && event.key === 'b') {
        const answerInput = document.getElementById('answer-input');
        if (answerInput !== null) {
          answerInput.focus();
        }
      }

      if (event.key === 'ArrowUp') {
        if (current.showAnswer && !current.idkDisabled) {
          onCorrectAnswer('pass');
        }
      }

      if (event.key === 'ArrowRight') {
        if (current.showAnswer && !current.idkDisabled) {
          onNearlyKnew();
        }
      }

      if (event.key === 'ArrowDown') {
        if (current.showAnswer && !current.idkDisabled) {
          if (current.useSoundEffects) {
            fail.play();
          }
          onIDontKnow();
        }
      }

      if (event.key === 'p') {
        if (sourceElement !== 'input') {
          if (current.questionCategory === 'pinyin') {
            onToggleShowPinyin();
          }
        }
      }

      if (event.key === 'a') {
        if (sourceElement !== 'input') {
          if (current.useAutoRecord) {
            current.recognition?.abort();
          } else {
            onListen();
          }
          setStateMerged((prevState) => ({
            useAutoRecord: !prevState.useAutoRecord,
          }));
        }
      }

      if (event.key === 'h') {
        if (sourceElement !== 'input') {
          onHint();
        }
      }

      if (event.key === 's') {
        if (sourceElement !== 'input') {
          if (speakerAvailable && current.chosenCharacter) {
            onSpeak(current.chosenCharacter);
          }
        }
      }

      // Ctrl+i has its own branch above, so it must not fall through to this
      // one as well: it did, and one keypress then ran onIDontKnow twice.
      if (event.key === 'i' && !event.ctrlKey) {
        if (sourceElement !== 'input') {
          if (!current.idkDisabled) {
            onIDontKnow();
          }
        }
      }
    },
    [
      getState,
      onContinue,
      onCorrectAnswer,
      onHint,
      onHomeClicked,
      onIDontKnow,
      onListen,
      onNearlyKnew,
      onShowAnswer,
      onSpeak,
      onToggleShowPinyin,
      props.isDemo,
      props.speechAvailable,
      setStateMerged,
    ],
  );

  // --- Effects ---

  useEffect(() => {
    if (!initializedRef.current) {
      initialiseSettings();
      initializedRef.current = true;
    }
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    document.addEventListener('mouseover', setInteraction);
    document.addEventListener('scroll', setInteraction);
    document.addEventListener('keydown', setInteraction);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('mouseover', setInteraction);
      document.removeEventListener('scroll', setInteraction);
      document.removeEventListener('keydown', setInteraction);
      ttsService.stopAll();
    };
  }, [initialiseSettings, onKeyDown, onKeyUp, setInteraction]);

  /**
   * Start a question: read it out, and open the mic when auto-record is on.
   *
   * It runs once per question, and `qNum` is the question. The other
   * dependencies below are callbacks that change identity whenever the
   * container re-renders, and grading a question re-renders it — the engine
   * reports its progress, and the container saves it. Without this guard the
   * effect ran again on a question that was already graded, so the word was
   * spoken a second time after a thumbs up or thumbs down and the mic reopened
   * on an answered question.
   */
  const startedQuestionRef = useRef<number | null>(null);
  useEffect(() => {
    const current = getState();

    if (current.testFinished) return;
    if (startedQuestionRef.current === state.qNum) return;
    startedQuestionRef.current = state.qNum;

    ttsService.stopAll();
    setStateMerged({
      gradeClicked: null,
      showQuestionPinyin: false,
      pauseAutoRecord: false,
      questionShownAt: Date.now(),
    });

    if (current.questionCategory === 'pinyin' && current.useSound && current.chosenCharacter) {
      onSpeak(current.chosenCharacter, current.useAutoRecord);
    }

    // The next question plays its audio as it shows, so fetch that audio now:
    // a play that waits for the Cloud call starts late (#576). The head of the
    // queue is the question on screen, and the next one is behind it.
    const next = current.queue[1];
    const nextWord = next && current.testSet[parseInt(next.index)];
    if (current.useSound && next?.qCategory === 'P' && nextWord) {
      ttsService.prefetch(nextWord[current.charSet]);
    }

    if (
      current.useAutoRecord &&
      props.speechAvailable &&
      answerQuizType(current) === 'input' &&
      !(current.questionCategory === 'pinyin' && current.useSound)
    ) {
      onListen();
    }
    if (current.answerCategory === 'character' && typeof current.answer === 'string') {
      setHanziWriter(current.answer);
    }
  }, [
    state.qNum,
    getState,
    onListen,
    onSpeak,
    props.speechAvailable,
    setHanziWriter,
    setStateMerged,
  ]);

  /**
   * Report the session's progress whenever the queue moves.
   *
   * Nothing outside the engine knows which questions are left, and the grades
   * reach Firestore only when the session finishes, so this is what the
   * container saves to make an abandoned session resumable. It fires on the
   * first question as well as each later one, because a session closed after
   * one answer is the case that loses the most. See issue #305.
   */
  const reportProgress = props.isDemo ? undefined : props.onProgress;
  // The head of the queue, once the learner has done something on it. A graded
  // question has left the queue, so its state is not saved.
  const headPair = state.queue[0];
  const headInProgress =
    headPair !== undefined &&
    headPair === state.currentPair &&
    state.outcome === null &&
    (state.gradeCap !== 'pass' ||
      state.hintShown ||
      state.disambiguatorShown ||
      state.alternativesSent.length > 0);
  const currentQuestion = useMemo(
    (): CurrentQuestion | undefined =>
      headInProgress
        ? {
            pair: headPair,
            aids: {
              gradeCap: state.gradeCap,
              hintShown: state.hintShown,
              charHints: state.charHints,
              showDisambiguator: state.showDisambiguator,
              disambiguatorShown: state.disambiguatorShown,
              alternativesSent: state.alternativesSent,
              missCount: state.missCount,
              toneErrorCount: state.toneErrorCount,
              firstWrongAnswer: state.firstWrongAnswer,
            },
          }
        : undefined,
    [
      headInProgress,
      headPair,
      state.gradeCap,
      state.hintShown,
      state.charHints,
      state.showDisambiguator,
      state.disambiguatorShown,
      state.alternativesSent,
      state.missCount,
      state.toneErrorCount,
      state.firstWrongAnswer,
    ],
  );
  useEffect(() => {
    if (!reportProgress) return;
    if (state.initialQueueLength === 0) return;
    reportProgress({
      queue: state.queue,
      gradeList: state.gradeList,
      initialQueueLength: state.initialQueueLength,
      // Saved only once the call returns, so that a session resumed before
      // then still makes it.
      ...(state.alternatives ? { alternatives: state.alternatives } : {}),
      ...(currentQuestion ? { current: currentQuestion } : {}),
    });
  }, [
    state.queue,
    state.gradeList,
    state.initialQueueLength,
    state.alternatives,
    currentQuestion,
    reportProgress,
  ]);

  const refreshSettings = useCallback(
    (updated: AudioSettings): void => {
      setStateMerged({
        useSound: updated.useSound && Boolean(props.synthAvailable),
        useSoundEffects: updated.useSoundEffects,
        useAutoRecord: updated.useAutoRecord,
        meaningQuizType: updated.meaningQuizType,
        pinyinQuizType: updated.pinyinQuizType,
      });
    },
    [props.synthAvailable, setStateMerged],
  );

  return {
    state,
    setStateMerged,
    onHomeClicked,
    onClickAddWords,
    onFocusEntry,
    onInputChanged,
    onKeyPress,
    onListen,
    onTapTone,
    onEditSyllable,
    onUseKeyboard,
    onSpeak,
    onCorrectAnswer,
    onNearlyKnew,
    onSubmitAnswer,
    onIDontKnow,
    onHint,
    onPlayHintSentence,
    onShowAnswer,
    onToggleShowPinyin,
    onToggleComponents,
    onContinue,
    onCountAsKnown,
    onToggleDisambiguator,
    refreshSettings,
  };
};
