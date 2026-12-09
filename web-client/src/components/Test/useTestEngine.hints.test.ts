/**
 * Tests for useTestEngine hint paths not covered by the main test file:
 * - showSentenceHint when getHintSentence returns null
 * - showSentenceHint when useSound=false (pinyin result path)
 * - showSentenceHint when getHintSentence rejects (error path)
 * - onHint toggle-off with character writer (hideOutline call)
 */
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';

vi.mock('./constants', () => ({
  beep: { play: vi.fn() },
  fail: { play: vi.fn() },
  createInitialState: vi.fn((props: { words?: unknown[] }) => ({
    testSet: props.words ?? [],
    queue: [],
    numWords: 5,
    charSet: 'simp',
    currentPair: null,
    answer: null,
    answerCategory: null,
    question: null,
    questionCategory: null,
    chosenCharacter: null,
    result: '',
    answerInput: '',
    idkDisabled: false,
    submitDisabled: false,
    progressBar: 0,
    initialQueueLength: 0,
    gradeList: [],
    gradeCap: 'pass',
    missedCharIndices: [],
    toneErrorCount: 0,
    alternativesSent: [],
    alternatives: null,
    scoreList: [],
    testFinished: false,
    showInputChars: [],
    drawnCharacters: [],
    numSpeakTries: 0,
    useSound: false,
    useHandwriting: false,
    pinyinQuizType: 'input',
    meaningQuizType: 'input',
    useAutoRecord: false,
    showErrorMessage: false,
    redoChar: false,
    sentenceWords: [],
    sentenceCheckStatus: 'idle',
    writer: null,
    qNum: 0,
    recognition: null,
    showPinyin: false,
    showHint: false,
    listening: false,
    priority: 'none',
    onlyPriority: false,
    showQuestionPinyin: false,
    hintLoading: false,
    showAnswer: false,
    gradeClicked: null,
    pauseAutoRecord: false,
    synthLoading: false,
    speechLoading: false,
    interaction: false,
    speechResult: false,
  })),
}));

vi.mock('../../services/dictionaryService', () => ({
  fetchAlternatives: vi.fn().mockResolvedValue([]),
}));

vi.mock('../../services/sentenceService', () => ({
  checkSentenceAvailability: vi.fn().mockResolvedValue(false),
  getHintSentence: vi.fn().mockResolvedValue(null),
}));

vi.mock('../../services/ttsService', () => ({
  speak: vi.fn(() => ({ play: vi.fn(), stop: vi.fn() })),
  prefetch: vi.fn(),
  stopAll: vi.fn(),
}));

vi.mock('pinyin-pro', () => ({
  pinyin: vi.fn((text: string, opts?: { type?: string; toneType?: string }) =>
    opts?.type === 'array' ? text.split('').map((c: string) => c) : text.split('').join(' '),
  ),
}));

import { renderHook, act } from '@testing-library/react';
import { useTestEngine } from './useTestEngine';
import { getHintSentence } from '../../services/sentenceService';
import * as ttsService from '../../services/ttsService';
import { pinyin } from 'pinyin-pro';
import { Word } from '../../types/models';
import { Props } from './types';

const makeWord = (overrides: Partial<Word> = {}): Word => ({
  id: 1,
  simp: '你好',
  trad: '你好',
  pinyin: 'nǐ hǎo',
  meaning: 'hello/hi',
  level: 1,
  ...overrides,
});

const makeProps = (overrides: Partial<Props> = {}): Props => ({
  words: [makeWord()],
  userId: 'user-1',
  speechAvailable: false,
  synthAvailable: false,
  isDemo: false,
  onFinishTest: vi.fn(),
  history: {
    push: vi.fn(),
    replace: vi.fn(),
    go: vi.fn(),
    goBack: vi.fn(),
    goForward: vi.fn(),
  } as any,
  location: { pathname: '/', search: '', hash: '', state: undefined } as any,
  match: { isExact: true, params: {}, path: '/', url: '/' } as any,
  ...overrides,
});

const mockWriter = {
  quiz: vi.fn(),
  setCharacter: vi.fn(),
  animateCharacter: vi.fn().mockResolvedValue(undefined),
  cancelQuiz: vi.fn(),
  showOutline: vi.fn(),
  hideOutline: vi.fn(),
};

beforeEach(() => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation((key: string) => {
    if (key === 'useHandwriting') return 'false';
    return null;
  });

  (window as any).HanziWriter = {
    create: vi.fn().mockReturnValue(mockWriter),
  };
});

afterEach(() => {
  vi.restoreAllMocks();
  delete (window as any).HanziWriter;
});

function renderEngineWithState(
  stateOverrides: Record<string, unknown>,
  propsOverrides: Partial<Props> = {},
) {
  const props = makeProps(propsOverrides);
  const { result } = renderHook(() => useTestEngine(props));

  act(() => {
    result.current.setStateMerged(stateOverrides as any);
  });

  return result;
}

// ---------------------------------------------------------------------------
// showSentenceHint — null sentence (line 701-703)
// ---------------------------------------------------------------------------
describe('useTestEngine — showSentenceHint when sentence is null', () => {
  it('sets result to "No example sentence found" when getHintSentence returns null', async () => {
    vi.mocked(getHintSentence).mockResolvedValueOnce(null);

    const result = renderEngineWithState({
      answerCategory: 'meaning',
      answer: ['hello'],
      chosenCharacter: '你好',
      showHint: false,
      useSound: false,
    });

    await act(async () => {
      result.current.onHint();
    });

    expect(result.current.state.result).toBe('No example sentence found');
    expect(result.current.state.hintLoading).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// showSentenceHint — useSound=false path (lines 709-715)
// ---------------------------------------------------------------------------
describe('useTestEngine — showSentenceHint with useSound=false shows pinyin', () => {
  it('displays pinyin result instead of playing audio when useSound is false', async () => {
    vi.mocked(getHintSentence).mockResolvedValueOnce({
      chinese: '你好吗',
      english: 'How are you?',
    });

    const result = renderEngineWithState({
      answerCategory: 'meaning',
      answer: ['hello'],
      chosenCharacter: '你好',
      showHint: false,
      useSound: false,
    });

    await act(async () => {
      result.current.onHint();
    });

    // pinyin mock joins chars with space: '你 好 吗'
    expect(vi.mocked(pinyin)).toHaveBeenCalledWith('你好吗', { toneType: 'num' });
    expect(result.current.state.showHint).toBe(true);
    expect(result.current.state.hintLoading).toBe(false);
    // the hint holds the pinyin output
    expect(result.current.state.hint).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// showSentenceHint — useSound=true path
// ---------------------------------------------------------------------------
describe('useTestEngine — showSentenceHint with useSound=true plays the sentence', () => {
  it('keeps the sentence to play again, with its pinyin, and leaves the word button alone', async () => {
    vi.mocked(getHintSentence).mockResolvedValueOnce({
      chinese: '你好吗',
      english: 'How are you?',
    });

    const result = renderEngineWithState({
      answerCategory: 'meaning',
      answer: ['hello'],
      chosenCharacter: '你好',
      showHint: false,
      useSound: true,
      interaction: true,
    });

    await act(async () => {
      result.current.onHint();
    });

    expect(vi.mocked(ttsService.speak)).toHaveBeenLastCalledWith('你好吗', expect.anything());
    expect(result.current.state.hintSentence).toBe('你好吗');
    expect(result.current.state.hint).toBeTruthy();
    expect(result.current.state.sentenceLoading).toBe(true);
    expect(result.current.state.synthLoading).toBe(false);

    vi.mocked(ttsService.speak).mockClear();
    act(() => {
      result.current.onPlayHintSentence();
    });
    expect(vi.mocked(ttsService.speak)).toHaveBeenCalledWith('你好吗', expect.anything());
  });
});

// ---------------------------------------------------------------------------
// showSentenceHint — error/catch path (lines 717-718)
// ---------------------------------------------------------------------------
describe('useTestEngine — showSentenceHint when getHintSentence rejects', () => {
  it('reports a hint that failed to load on the status line', async () => {
    vi.mocked(getHintSentence).mockRejectedValueOnce(new Error('network failure'));

    const result = renderEngineWithState({
      answerCategory: 'meaning',
      answer: ['hello'],
      chosenCharacter: '你好',
      showHint: false,
      useSound: false,
    });

    await act(async () => {
      result.current.onHint();
    });

    expect(result.current.state.result).toBe("Couldn't load hint");
    expect(result.current.state.hintLoading).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// onHint on a drawn character: no toggle-off (#631)
// ---------------------------------------------------------------------------
describe('useTestEngine — onHint dismiss hides character outline', () => {
  it('keeps the glosses on the card and flashes the outline on the next press', () => {
    mockWriter.showOutline.mockClear();

    const result = renderEngineWithState({
      answerCategory: 'character',
      answer: '你',
      writingIndex: 0,
      writer: mockWriter,
      showHint: true,
      hint: 'person + you',
      charHints: [{ glosses: true, outline: false, strokes: [] }],
      gradeList: [],
      gradeCap: 'lapse',
      missedCharIndices: [0],
    });

    act(() => {
      result.current.onHint();
    });

    expect(mockWriter.showOutline).toHaveBeenCalled();
    expect(result.current.state.showHint).toBe(true);
    expect(result.current.state.hint).toBe('person + you');
  });

  it('does NOT call hideOutline when toggling hint off for non-character answer', () => {
    mockWriter.hideOutline.mockClear();

    const result = renderEngineWithState({
      answerCategory: 'pinyin',
      answer: 'ni3 hao3',
      showHint: true,
      hint: 'n__ h__',
    });

    act(() => {
      result.current.onHint();
    });

    expect(mockWriter.hideOutline).not.toHaveBeenCalled();
    expect(result.current.state.showHint).toBe(false);
  });
});

describe('useTestEngine — hint after the question is graded', () => {
  it('leaves the result line alone once the question is graded', () => {
    const result = renderEngineWithState({
      answerCategory: 'pinyin',
      answer: 'ni3 hao3',
      idkDisabled: true,
      result: "Answer was: 'ni3 hao3'",
    });

    act(() => {
      result.current.onHint();
    });

    expect(result.current.state.result).toBe("Answer was: 'ni3 hao3'");
    expect(result.current.state.showHint).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// showSentenceHint — loading state and late answers
// ---------------------------------------------------------------------------
describe('useTestEngine — hint loading state', () => {
  it('sets hintLoading while the sentence loads', async () => {
    let resolveHint: (value: { chinese: string; english: string } | null) => void = () => {};
    vi.mocked(getHintSentence).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveHint = resolve;
        }),
    );

    const result = renderEngineWithState({
      answerCategory: 'meaning',
      answer: ['hello'],
      chosenCharacter: '你好',
      showHint: false,
      useSound: false,
    });

    act(() => {
      result.current.onHint();
    });

    expect(result.current.state.hintLoading).toBe(true);

    await act(async () => {
      resolveHint({ chinese: '你好吗', english: 'How are you?' });
    });

    expect(result.current.state.hintLoading).toBe(false);
  });

  it('ignores a second click while the sentence loads', () => {
    vi.mocked(getHintSentence).mockClear();
    vi.mocked(getHintSentence).mockImplementationOnce(() => new Promise(() => {}));

    const result = renderEngineWithState({
      answerCategory: 'meaning',
      answer: ['hello'],
      chosenCharacter: '你好',
      showHint: false,
      useSound: false,
    });

    act(() => {
      result.current.onHint();
    });
    act(() => {
      result.current.onHint();
    });

    expect(vi.mocked(getHintSentence)).toHaveBeenCalledTimes(1);
  });

  it('drops a hint that arrives after the question changed', async () => {
    let resolveHint: (value: { chinese: string; english: string } | null) => void = () => {};
    vi.mocked(getHintSentence).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveHint = resolve;
        }),
    );

    const result = renderEngineWithState({
      answerCategory: 'meaning',
      answer: ['hello'],
      chosenCharacter: '你好',
      showHint: false,
      useSound: false,
    });

    act(() => {
      result.current.onHint();
    });

    act(() => {
      result.current.setStateMerged({ chosenCharacter: '再见' } as any);
    });

    await act(async () => {
      resolveHint({ chinese: '你好吗', english: 'How are you?' });
    });

    expect(result.current.state.showHint).toBe(false);
    expect(result.current.state.result).toBe('');
    expect(result.current.state.hintLoading).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// onHint on a writer whose stroke data failed to load
// ---------------------------------------------------------------------------
describe('useTestEngine — outline hint without stroke data', () => {
  // Sentry JAVASCRIPT-REACT-9: the Hint button threw after the data failed to load
  it('does not throw or cap the grade when the writer has no character', () => {
    const failedWriter = {
      ...mockWriter,
      showOutline: vi.fn(() => {
        throw new Error('Failed to load character data. Call setCharacter and try again.');
      }),
    };

    const result = renderEngineWithState({
      answerCategory: 'character',
      writer: failedWriter,
      showHint: false,
      gradeCap: 'pass',
    });

    expect(() => {
      act(() => {
        result.current.onHint();
      });
    }).not.toThrow();
    expect(result.current.state.gradeCap).toBe('pass');
  });
});
