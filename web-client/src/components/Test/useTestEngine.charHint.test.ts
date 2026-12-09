/**
 * Tests for the hint of a drawn character (`CM`): the glosses of its parts,
 * then the outline, which is a reveal. The stroke highlight on one stroke caps
 * the character at `lapse`, and on two or more strokes grades it `fail`. See
 * issue #631 and docs/adr/0022-the-character-outline-is-a-reveal.md.
 *
 * The engine runs a planned session of `CM` questions, and Hanzi Writer is a
 * mock whose quiz callbacks the tests call as the learner draws.
 */
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';

vi.mock('howler', () => ({
  Howl: class {
    play = vi.fn();
    stop = vi.fn();
  },
}));

vi.mock('../../services/dictionaryService', () => ({
  fetchAlternatives: vi.fn().mockResolvedValue([]),
}));

vi.mock('../../services/sentenceService', () => ({
  checkSentenceAvailability: vi.fn().mockResolvedValue(false),
  getHintSentence: vi.fn().mockResolvedValue(null),
}));

vi.mock('../../services/ttsService', () => ({
  speak: vi.fn(),
  prefetch: vi.fn(),
  stopAll: vi.fn(),
}));

vi.mock('../../services/breakdownService', () => ({
  breakdownOf: vi.fn(),
}));

import { renderHook, act } from '@testing-library/react';

import { useTestEngine } from './useTestEngine';
import { nextCharHintStep } from './charHint';
import { canCountAsKnown } from './countAsKnown';
import { breakdownOf, Breakdown } from '../../services/breakdownService';
import { Props } from './types';
import { QueuePair, Word } from '../../types/models';
import { SessionPlan } from './Logic/TestLogic';
import { VocabProgress } from '../../utils/savedSession';

const makeWord = (id: number, simp: string, meaning: string): Word => ({
  id,
  simp,
  trad: simp,
  pinyin: 'pin1',
  meaning,
  level: 1,
  due_date: '2020/01/01',
});

const JIAO = makeWord(1, '较', 'compare');
const NIHAO = makeWord(2, '你好', 'hello');
const SPARE = makeWord(3, '我', 'I');

const cm = (index: string): QueuePair => ({ index, aCategory: 'C', qCategory: 'M' });

/** The breakdowns of the characters, with their parts out of stroke order. */
const BREAKDOWNS: Record<string, Breakdown> = {
  较: {
    c: '较',
    p: [
      { c: '交', s: [4, 5, 6, 7, 8, 9], l: 'exchange' },
      { c: '车', s: [0, 1, 2, 3], l: 'vehicle' },
    ],
  },
  你: {
    c: '你',
    p: [
      { c: '亻', s: [0, 1], l: 'person' },
      { c: '尔', s: [2, 3, 4, 5, 6], l: 'you' },
    ],
  },
  好: {
    c: '好',
    p: [
      { c: '女', s: [0, 1, 2], l: 'woman' },
      { c: '子', s: [3, 4, 5], l: 'child' },
    ],
  },
  // A character that does not split has no glosses.
  我: { c: '我', p: null },
};

interface QuizOptions {
  onMistake: (data: { strokeNum: number; mistakesOnStroke: number }) => void;
  onComplete: () => void;
}

const writer = {
  quiz: vi.fn(),
  setCharacter: vi.fn(),
  animateCharacter: vi.fn().mockResolvedValue(undefined),
  cancelQuiz: vi.fn(),
  showOutline: vi.fn(),
  hideOutline: vi.fn(),
};

/** The quiz callbacks of the character the learner draws now. */
const quiz = (): QuizOptions => writer.quiz.mock.calls[writer.quiz.mock.calls.length - 1][0];

const makeProps = (words: Word[], overrides: Partial<Props> = {}): Props =>
  ({
    words,
    plan: {
      words,
      queue: words.map((_, i) => cm(String(i))),
      newWords: [],
    } satisfies SessionPlan,
    userId: 'user-1',
    speechAvailable: false,
    synthAvailable: false,
    isDemo: false,
    onFinishTest: vi.fn(),
    history: { push: vi.fn(), replace: vi.fn() },
    location: { pathname: '/', search: '', hash: '', state: undefined },
    match: { isExact: true, params: {}, path: '/', url: '/' },
    ...overrides,
  }) as unknown as Props;

/** A session that asks `asked` first, with a spare question so the grade stays in state. */
async function session(asked: Word, overrides: Partial<Props> = {}) {
  const props = makeProps([asked, SPARE], overrides);
  const hook = renderHook(() => useTestEngine(props));
  // The glosses of the first character load as its writer starts.
  await flush();
  return hook.result;
}

type Engine = Awaited<ReturnType<typeof session>>;

async function flush() {
  for (let tick = 0; tick < 3; tick++) {
    await act(async () => {
      await Promise.resolve();
    });
  }
}

async function hint(result: Engine) {
  await act(async () => {
    result.current.onHint();
  });
  await flush();
}

/** Draw the current character to its end. */
async function complete() {
  act(() => {
    quiz().onComplete();
  });
  await act(async () => {
    vi.advanceTimersByTime(1000);
  });
  await flush();
}

function highlight(strokeNum: number) {
  act(() => {
    for (let miss = 1; miss <= 6; miss++) quiz().onMistake({ strokeNum, mistakesOnStroke: miss });
  });
}

const step = (result: Engine) => nextCharHintStep(result.current.state);

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.clearAllMocks();
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation((key: string) => {
    if (key === 'charSet') return 'simp';
    return null;
  });
  (window as any).HanziWriter = { create: vi.fn().mockReturnValue(writer) };
  vi.mocked(breakdownOf).mockImplementation((c: string) =>
    Promise.resolve(BREAKDOWNS[c] ?? { c, p: null }),
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  delete (window as any).HanziWriter;
});

describe('useTestEngine — the hint of a drawn character', () => {
  it('shows the glosses in stroke order on the first press, and caps at lapse', async () => {
    const result = await session(JIAO);
    expect(step(result)).toBe('glosses');

    await hint(result);

    expect(result.current.state.hint).toBe('vehicle + exchange');
    expect(result.current.state.showHint).toBe(true);
    expect(writer.showOutline).not.toHaveBeenCalled();
    expect(step(result)).toBe('outline');

    await complete();
    expect(result.current.state.gradeList[0]).toMatchObject({
      direction: 'CM',
      result: 'lapse',
      hint: true,
      outline: false,
      strokeHints: 0,
    });
  });

  it('flashes the outline on the second press, and grades fail', async () => {
    const result = await session(JIAO);

    await hint(result);
    await hint(result);

    expect(writer.showOutline).toHaveBeenCalledTimes(1);
    await act(async () => {
      vi.advanceTimersByTime(1000);
    });
    expect(writer.hideOutline).toHaveBeenCalled();

    await complete();
    expect(result.current.state.gradeList[0]).toMatchObject({
      result: 'fail',
      hint: true,
      outline: true,
      revealed: false,
    });
  });

  it('flashes the outline again on later presses at no extra cost', async () => {
    const result = await session(JIAO);

    await hint(result);
    await hint(result);
    await hint(result);
    await hint(result);

    expect(writer.showOutline).toHaveBeenCalledTimes(3);
    expect(step(result)).toBe('outline');
    await complete();
    expect(result.current.state.gradeList).toMatchObject([{ result: 'fail', outline: true }]);
  });

  it('starts at the outline on a character with no parts', async () => {
    const result = await session(SPARE);
    expect(step(result)).toBe('outline');

    await hint(result);

    expect(writer.showOutline).toHaveBeenCalledTimes(1);
    expect(result.current.state.hint).toBeNull();
    await complete();
    expect(result.current.state.gradeList[0]).toMatchObject({
      result: 'fail',
      hint: false,
      outline: true,
    });
  });

  it('treats a breakdown that does not load as no glosses, and does not cap', async () => {
    vi.mocked(breakdownOf).mockRejectedValue(new Error('offline'));
    const result = await session(JIAO);

    expect(result.current.state.gradeCap).toBe('pass');
    expect(step(result)).toBe('outline');
  });

  it('costs nothing when a press waits for glosses that do not load', async () => {
    let fail: (error: Error) => void = () => {};
    vi.mocked(breakdownOf).mockImplementation(
      () => new Promise<Breakdown>((_, reject) => (fail = reject)),
    );
    const result = await session(JIAO);

    await act(async () => {
      result.current.onHint();
    });
    expect(result.current.state.hintLoading).toBe(true);
    fail(new Error('offline'));
    await flush();

    expect(result.current.state.hintLoading).toBe(false);
    expect(result.current.state.gradeCap).toBe('pass');
    expect(result.current.state.hintShown).toBe(false);
    expect(writer.showOutline).not.toHaveBeenCalled();
    expect(step(result)).toBe('outline');
  });

  describe('a word of two characters', () => {
    it('starts each character at the glosses, and shows only its own', async () => {
      const result = await session(NIHAO);

      await hint(result);
      await hint(result);
      expect(result.current.state.hint).toBe('person + you');

      await complete();
      expect(result.current.state.writingIndex).toBe(1);
      expect(result.current.state.showHint).toBe(false);
      expect(step(result)).toBe('glosses');

      await hint(result);
      expect(result.current.state.hint).toBe('woman + child');
      expect(writer.showOutline).toHaveBeenCalledTimes(1);
    });

    it('ignores a press while the writer moves to the next character', async () => {
      const result = await session(NIHAO);

      act(() => {
        quiz().onComplete();
      });
      await hint(result);
      await hint(result);

      expect(writer.showOutline).not.toHaveBeenCalled();
      expect(result.current.state.charHints).toEqual([]);

      await act(async () => {
        vi.advanceTimersByTime(1000);
      });
      await hint(result);
      expect(result.current.state.hint).toBe('woman + child');
    });

    it('takes the worst grade of its characters', async () => {
      const result = await session(NIHAO);

      await hint(result);
      await hint(result);
      await complete();
      await complete();

      expect(result.current.state.gradeList[0]).toMatchObject({ result: 'fail', outline: true });
    });

    it('caps at lapse when only one character had the glosses', async () => {
      const result = await session(NIHAO);

      await complete();
      await hint(result);
      await complete();

      expect(result.current.state.gradeList[0]).toMatchObject({ result: 'lapse', hint: true });
      expect(result.current.state.componentReviewChars).toEqual(['好']);
    });
  });

  describe('the stroke highlight', () => {
    it('caps a character at lapse on one stroke', async () => {
      const result = await session(JIAO);

      highlight(3);
      await complete();

      expect(result.current.state.gradeList[0]).toMatchObject({
        result: 'lapse',
        hint: false,
        strokeHints: 1,
      });
    });

    it('grades a character fail on two strokes', async () => {
      const result = await session(JIAO);

      highlight(3);
      highlight(5);
      await complete();

      expect(result.current.state.gradeList[0]).toMatchObject({
        result: 'fail',
        hint: false,
        outline: false,
        strokeHints: 2,
      });
    });

    it('counts the strokes of each character apart, and sums them in the log', async () => {
      const result = await session(NIHAO);

      highlight(0);
      await complete();
      highlight(0);
      await complete();

      expect(result.current.state.gradeList[0]).toMatchObject({
        result: 'lapse',
        strokeHints: 2,
      });
    });
  });

  describe('count as known', () => {
    it('changes a stroke-check fail to a pass', async () => {
      const result = await session(JIAO);
      highlight(3);
      highlight(5);
      await complete();

      expect(canCountAsKnown(result.current.state)).toBe(true);
      act(() => {
        result.current.onCountAsKnown();
      });

      expect(result.current.state.gradeList[0]).toMatchObject({
        result: 'pass',
        overridden: true,
        strokeHints: 2,
      });
    });

    it('is not offered after the glosses', async () => {
      const result = await session(JIAO);
      await hint(result);
      highlight(3);
      highlight(5);
      await complete();

      expect(result.current.state.outcome).toBe('fail');
      expect(canCountAsKnown(result.current.state)).toBe(false);
      act(() => {
        result.current.onCountAsKnown();
      });
      expect(result.current.state.gradeList[0]).toMatchObject({ result: 'fail' });
    });

    it('is not offered after the outline', async () => {
      const result = await session(SPARE);
      await hint(result);
      highlight(1);
      await complete();

      expect(canCountAsKnown(result.current.state)).toBe(false);
    });

    it('is not offered after "I don\'t know"', async () => {
      const result = await session(JIAO);
      highlight(3);
      highlight(5);
      await act(async () => {
        result.current.onIDontKnow();
      });
      await flush();

      expect(result.current.state.gradeList[0]).toMatchObject({ result: 'fail', revealed: true });
      expect(canCountAsKnown(result.current.state)).toBe(false);
    });
  });

  it('steps through the same two steps with the h key', async () => {
    const result = await session(JIAO);
    const press = async () => {
      await act(async () => {
        document.body.dispatchEvent(new KeyboardEvent('keyup', { key: 'h', bubbles: true }));
      });
      await flush();
    };

    await press();
    expect(result.current.state.hint).toBe('vehicle + exchange');
    expect(writer.showOutline).not.toHaveBeenCalled();

    await press();
    expect(writer.showOutline).toHaveBeenCalledTimes(1);
  });

  it('keeps the step and the cap of each character in a resumed session', async () => {
    const onProgress = vi.fn();
    const first = await session(NIHAO, { onProgress });
    await hint(first);
    await hint(first);
    await complete();
    await hint(first);

    const saved = onProgress.mock.calls[onProgress.mock.calls.length - 1][0] as VocabProgress;
    expect(saved.current?.aids).toMatchObject({
      gradeCap: 'fail',
      hintShown: true,
      charHints: [
        { glosses: true, outline: true, strokes: [] },
        { glosses: true, outline: false, strokes: [] },
      ],
    });

    const resumed = await session(NIHAO, { resume: saved });
    // The writer starts again at the first character, which used both steps.
    expect(step(resumed)).toBe('outline');
    await complete();
    expect(step(resumed)).toBe('outline');
    await complete();
    expect(resumed.current.state.gradeList[0]).toMatchObject({
      result: 'fail',
      hint: true,
      outline: true,
    });
  });
});

describe('useTestEngine — the review log of a typed question', () => {
  it('records no outline and no stroke highlights', async () => {
    const props = makeProps([JIAO, SPARE], {
      plan: {
        words: [JIAO, SPARE],
        queue: [
          { index: '0', aCategory: 'M', qCategory: 'C' },
          { index: '1', aCategory: 'M', qCategory: 'C' },
        ],
        newWords: [],
      },
    });
    const { result } = renderHook(() => useTestEngine(props));
    await flush();

    act(() => {
      result.current.setStateMerged({ answerInput: 'compare' });
    });
    act(() => {
      result.current.onSubmitAnswer();
    });

    const [grade] = result.current.state.gradeList;
    expect(grade).toMatchObject({ direction: 'MC', hint: false });
    expect(grade).not.toHaveProperty('outline');
    expect(grade).not.toHaveProperty('strokeHints');
  });
});
