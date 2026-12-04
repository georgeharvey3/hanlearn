import { RouteComponentProps } from 'react-router-dom';

import {
  DirectionGrade,
  DirectionResult,
  Word,
  QueuePair,
  WordDirectionResults,
  WordScore,
} from '../../types/models';
import { QuizType } from '../../utils/audioSettings';
import { VocabProgress } from '../../utils/savedSession';
import { SessionPlan } from './Logic/TestLogic';
import { RemoteAlternatives } from '../../utils/alternativeAnswers';
import { Tone } from '../../utils/tonePicker';

export interface TestState {
  testSet: Word[];
  queue: QueuePair[];
  charSet: 'simp' | 'trad';
  currentPair: QueuePair | null;
  answer: string | string[] | null;
  answerCategory: string | null;
  question: string | string[] | null;
  questionCategory: string | null;
  chosenCharacter: string | null;
  result: string;
  answerInput: string;
  idkDisabled: boolean;
  submitDisabled: boolean;
  progressBar: number;
  initialQueueLength: number;
  /**
   * The grade of every question the session has finished, in the order the
   * questions were asked. finishTest reschedules exactly these, so a direction
   * the session did not ask keeps the bank and due date it already holds.
   */
  gradeList: DirectionGrade[];
  /**
   * The best grade the current question can still get. It starts at `pass` and
   * a wrong first attempt, five misses on one stroke, or the stroke outline
   * drops it to `lapse`. "I don't know" and the reveal grade `fail` outright,
   * so they do not read this.
   */
  gradeCap: Exclude<DirectionResult, 'fail'>;
  /** Tone errors collected on the current question. */
  toneErrorCount: number;
  /**
   * Wrong submissions of a typed answer, or missed strokes of a drawn one, on
   * the current question. A spoken transcript is not a submission until the
   * learner sends it. The review log reads it.
   */
  missCount: number;
  /**
   * The positions of the characters of a drawn answer that the learner
   * missed: five misses on one stroke, or the outline hint. The breakdown
   * after a lapse shows only these.
   */
  missedCharIndices: number[];
  /**
   * Whether the learner asked for a hint during the current question. The
   * outline that the writer shows after five misses on one stroke is not one.
   */
  hintShown: boolean;
  /**
   * The syllables of the tone picker, without tones, or null when it is not
   * on screen. A pinyin transcript fills them; the learner taps each tone.
   * They come from the transcript, never from the asked word. See #630.
   */
  toneSyllables: string[] | null;
  /** The tone tapped on each syllable of the tone picker, or null for none yet. */
  toneTaps: (Tone | null)[];
  /** The syllables of the tone picker that the last "Incorrect tones" marked. */
  toneWrong: boolean[];
  /**
   * Whether the answer of the current question started as a transcript in
   * the tone picker. It stays true when the learner changes to the keyboard.
   */
  answerSpoken: boolean;
  /** Whether the learner sent an attempt of the current question that started as a transcript. */
  spokenSent: boolean;
  /** The first wrong typed answer of the current question, or null. */
  firstWrongAnswer: string | null;
  /** The alternative answers sent on the current question, in order. */
  alternativesSent: string[];
  /**
   * The alternative answers of the session from the dictionary, by question.
   * Null until the call at the start of the session returns, and for good
   * when it fails: the learner's own words still apply.
   */
  alternatives: RemoteAlternatives | null;
  /** When the current question came on screen, in ms, or null before the first. */
  questionShownAt: number | null;
  scoreList: WordScore[];
  testFinished: boolean;
  showInputChars: string[];
  drawnCharacters: string[];
  useSound: boolean;
  useSoundEffects: boolean;
  useHandwriting: boolean;
  meaningQuizType: QuizType;
  pinyinQuizType: QuizType;
  useAutoRecord: boolean;
  showErrorMessage: boolean;
  redoChar: boolean;
  writer: HanziWriterInstance | null;
  qNum: number;
  recognition: SpeechRecognition | null;
  showPinyin: boolean;
  showHint: boolean;
  listening: boolean;
  priority: string;
  onlyPriority: boolean;
  showQuestionPinyin: boolean;
  hintLoading: boolean;
  showAnswer: boolean;
  /**
   * The characters whose components the session is offering after a missed
   * question, or [] when it is not offering any. A non-empty list holds the
   * session on the reveal: the next question waits for Continue.
   */
  componentReviewChars: string[];
  /** Whether the component breakdown of those characters is expanded. */
  showComponents: boolean;
  /**
   * Whether a graded question is waiting for Continue. A typed, spoken or
   * drawn answer holds the session on its reveal, and so does a question with
   * components to review. A flashcard grade moves on by itself otherwise.
   */
  awaitingContinue: boolean;
  /** The grade the current question got, or null while it is ungraded. */
  outcome: DirectionResult | null;
  /**
   * The text the hint shows on the card: the initials of each syllable, or
   * the pinyin of an example sentence. Null for a hint that has no text, such
   * as a stroke outline.
   */
  hint: string | null;
  /**
   * The example sentence of a hint that plays aloud, so the card can play it
   * again. Null when sound is off or the hint is not a sentence.
   */
  hintSentence: string | null;
  /**
   * Whether the disambiguator is on the card: the characters of a pinyin
   * question (`MP`), or the pinyin of a character question (`MC`). The card
   * offers it only after an alternative answer. See issue #348.
   */
  showDisambiguator: boolean;
  /** Whether the disambiguator was on the card at any time during the current question. */
  disambiguatorShown: boolean;
  /** The character of the answer the learner is writing, counted from 0. */
  writingIndex: number;
  /**
   * The grade button the learner pressed on the current flashcard question, or
   * null while the question is ungraded. It styles the three buttons, so it is
   * set however the grade was given, by mouse or by keyboard.
   */
  gradeClicked: DirectionResult | null;
  pauseAutoRecord: boolean;
  synthLoading: boolean;
  /** Whether the example sentence of a hint is loading its audio. */
  sentenceLoading: boolean;
  speechLoading: boolean;
  interaction: boolean;
  speechResult: boolean;
}

export interface ReduxProps {
  userId: string | null;
  speechAvailable: boolean;
  synthAvailable: boolean;
  voice?: SpeechSynthesisVoice;
  lang?: string;
  onFinishTest: (results: WordDirectionResults[]) => void;
}

export interface OwnProps {
  words: Word[];
  /**
   * Every word of the learner, not only the session's, for the alternative
   * answers. The demo and the unit tests fall back to `words`.
   */
  collection?: Word[];
  /**
   * The plan the session runs, built by TestWords so that the Learn step and
   * the queue agree on which new words the session admits. The engine plans for
   * itself only when this is absent, which is the demo and the unit tests.
   */
  plan?: SessionPlan;
  /**
   * The progress of a session the learner chose to resume: the questions it has
   * left and the grades it has already collected. The queue replaces the
   * plan's, so `plan` must be the same plan the saved queue indexes into.
   */
  resume?: VocabProgress;
  /**
   * Reports the queue and the grades after each graded question, so that the
   * container can save the session. See issue #305.
   */
  onProgress?: (progress: VocabProgress) => void;
  isDemo?: boolean;
  onVocabComplete?: (scores: WordScore[]) => void;
  devTestFinished?: boolean;
  practiceMode?: boolean;
}

export type Props = ReduxProps & OwnProps & RouteComponentProps;

export type TestStateUpdate = Partial<TestState> | ((prevState: TestState) => Partial<TestState>);
