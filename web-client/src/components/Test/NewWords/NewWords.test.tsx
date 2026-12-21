/**
 * Tests for NewWords: the introduction of new words before the test.
 *
 * Each word goes through three steps, Understand, Speak and Write. Continue
 * moves on from any step, finished or not, and Skip to test ends the
 * introduction. The steps record no
 * result, so the only way out is `startTest`.
 */
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';

vi.mock('../../../firebase/config', () => ({ auth: {}, db: {}, functions: {} }));
vi.mock('../../../services/dictionaryService', () => ({
  searchWord: vi.fn(),
}));
vi.mock('../../../services/breakdownService', () => ({ breakdownOf: vi.fn() }));
vi.mock('../../../services/partReportService', () => ({ reportPart: vi.fn() }));
vi.mock('../../../utils/charDataLoader', () => ({
  loadCharData: vi.fn(),
  onCharDataError: vi.fn(),
}));
vi.mock('../../../services/sentenceService', () => ({ getSegmentedSentence: vi.fn() }));
vi.mock('../../../services/errorReporting', () => ({ reportError: vi.fn() }));
vi.mock('../../../utils/soundEffects', () => ({ playSuccess: vi.fn() }));
vi.mock('../../../services/ttsService', () => ({
  speak: vi.fn(),
  prefetch: vi.fn(),
  stopAll: vi.fn(),
}));

import React from 'react';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import NewWords from './NewWords';
import { renderWithProviders, authenticatedState, createTestStore } from '../../../test/utils';
import { Word } from '../../../types/models';
import { searchWord } from '../../../services/dictionaryService';
import { Breakdown, breakdownOf } from '../../../services/breakdownService';
import { loadCharData } from '../../../utils/charDataLoader';
import { getSegmentedSentence } from '../../../services/sentenceService';
import * as ttsService from '../../../services/ttsService';
import { playSuccess } from '../../../utils/soundEffects';
import { clearCharacterGlossCache } from '../ComponentReview/glossCache';
import { copy } from '../../../copy';

const makeWord = (id: number, simp: string, pinyin: string, meaning: string): Word => ({
  id,
  simp,
  trad: simp,
  pinyin,
  meaning,
  level: 1,
  due_date: new Date().toISOString(),
});

const diannao = makeWord(1, '电脑', 'dian4 nao3', 'computer/CL:臺|台[tai2]');
// 我的电脑很新。 The build writes the Han segments; the service adds the gaps.
const segment = (s: string, t: string, p = '', e = '') => ({ s, t, p, e });
const diannaoSentence = {
  sentence: {
    id: 's1',
    chinese: {
      sentence: '我的电脑很新。',
      simplified: '我的电脑很新。',
      highlight: [[2, 4]],
      segments: [
        segment('我的', '我的', 'wǒ de', 'my'),
        segment('电脑', '電腦', 'diàn nǎo', 'computer'),
        segment('很', '很', 'hěn', 'very'),
        segment('新', '新', 'xīn', 'new/fresh'),
        segment('。', '。'),
      ],
      targetIndex: 1,
    },
    english: { sentence: 'My computer is new.', highlight: [] },
  },
  totalCount: 2,
};

// The breakdown files of 电 and 脑, as the build writes them (#528).
const BREAKDOWNS: Record<string, Breakdown> = {
  电: {
    c: '电',
    p: [
      { c: '日', s: [0, 1, 2, 3], l: 'sun', y: 'rì' },
      { c: '乚', s: [4], l: 'hook', y: 'yǐn' },
    ],
  },
  脑: {
    c: '脑',
    p: [
      { c: '⺼', s: [0, 1, 2, 3], l: 'flesh' },
      {
        c: '㐫',
        s: [4, 5, 6, 7, 8, 9],
        l: null,
        p: [
          { c: '亠', s: [4, 5], l: 'lid', y: 'tóu' },
          { c: '凶', s: [6, 7, 8, 9], l: 'fierce', y: 'xiōng' },
        ],
      },
    ],
  },
};
const STROKES: Record<string, number> = { 电: 5, 脑: 10 };

const xiuxi = makeWord(2, '休息', 'xiu1 xi5', 'rest/to take a break');

function makeStore(speechAvailable = true) {
  return createTestStore({
    ...authenticatedState(),
    settings: { speechAvailable, synthAvailable: false, lang: 'zh-CN' },
  });
}

// The trace box: a Hanzi Writer quiz that the test completes by hand.
let completeTrace: () => void = () => {};
function installHanziWriter() {
  (window as unknown as { HanziWriter: unknown }).HanziWriter = {
    create: () => ({
      quiz: ({ onComplete }: { onComplete: () => void }) => {
        completeTrace = onComplete;
      },
    }),
  };
}

// The speech recognizer: the test plays its events.
let recognizer: Record<string, (event?: unknown) => void> = {};
function installRecognition() {
  class FakeRecognition {
    lang = '';
    start = vi.fn(() => recognizer.audiostart?.());
    stop = vi.fn();
    abort = vi.fn();
    addEventListener = (event: string, handler: (e?: unknown) => void) => {
      recognizer[event] = handler;
    };
  }
  (window as unknown as { webkitSpeechRecognition: unknown }).webkitSpeechRecognition =
    FakeRecognition;
}

const render = (words: Word[], startTest = vi.fn(), speechAvailable = true) =>
  renderWithProviders(<NewWords words={words} startTest={startTest} />, {
    store: makeStore(speechAvailable),
  });

const currentStep = () =>
  within(screen.getByRole('navigation', { name: 'Steps' }))
    .getAllByRole('button')
    .find((b) => b.getAttribute('aria-current') === 'step')?.textContent;

beforeEach(() => {
  vi.clearAllMocks();
  clearCharacterGlossCache();
  localStorage.clear();
  recognizer = {};
  installHanziWriter();
  installRecognition();
  vi.mocked(searchWord).mockImplementation(async (char: string) =>
    char === '电'
      ? [makeWord(10, '电', 'dian4', 'electric/electricity')]
      : [makeWord(11, char, 'nao3', 'brain/mind/head')],
  );
  vi.mocked(getSegmentedSentence).mockResolvedValue({ sentence: null, totalCount: 0 });
  vi.mocked(breakdownOf).mockImplementation(async (char: string) => BREAKDOWNS[char]);
  vi.mocked(loadCharData).mockImplementation((char, onLoad) =>
    onLoad({ strokes: Array.from({ length: STROKES[char] ?? 0 }, (_, i) => `M${i} 0`) }),
  );
});

describe('NewWords — the audio of the next word', () => {
  it('fetches the audio of the next word while the learner reads this one', () => {
    render([diannao, xiuxi]);
    expect(ttsService.prefetch).toHaveBeenCalledWith('休息');
  });

  it('fetches nothing when the sound is off', () => {
    localStorage.setItem('useSound', 'false');
    render([diannao, xiuxi]);
    expect(ttsService.prefetch).not.toHaveBeenCalled();
  });
});

describe('NewWords — the session bar and the steps', () => {
  it('shows the stage, the word count and the Understand step first', () => {
    render([diannao, xiuxi]);
    expect(screen.getByText('New words')).toBeInTheDocument();
    expect(screen.getByText('1 / 2')).toBeInTheDocument();
    expect(currentStep()).toBe('Understand');
  });

  it('Continue walks from Understand to Speak to Write', async () => {
    const user = userEvent.setup();
    render([diannao]);

    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(currentStep()).toBe('Speak');
    expect(screen.getByText('Say the word')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(currentStep()).toBe('Write');
  });

  it('a tap on the rail opens that step', async () => {
    const user = userEvent.setup();
    render([diannao]);
    await user.click(screen.getByRole('button', { name: 'Write' }));
    expect(currentStep()).toBe('Write');
  });
});

describe('NewWords — Understand', () => {
  it('lists each character with its pinyin and senses', async () => {
    render([diannao]);
    const row = screen.getByRole('button', { name: /^电/ });
    expect(await within(row).findByText('electric · electricity')).toBeInTheDocument();
    expect(within(row).getByText('diàn')).toBeInTheDocument();
  });

  it('shows a placeholder in each character row until its senses load', async () => {
    let release: () => void = () => {};
    const pending = new Promise<void>((resolve) => {
      release = resolve;
    });
    vi.mocked(searchWord).mockImplementation(async (char: string) => {
      await pending;
      return [makeWord(10, char, 'dian4', 'electric/electricity')];
    });
    render([diannao]);

    const row = screen.getByRole('button', { name: /^电/ });
    expect(
      within(row).getByRole('progressbar', { name: copy.test.definitionLoading('电') }),
    ).toBeInTheDocument();
    // The word gives the reading, so it shows before the lookup returns.
    expect(within(row).getByText('diàn')).toBeInTheDocument();

    release();
    expect(await within(row).findByText('electric · electricity')).toBeInTheDocument();
    expect(within(row).queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it("shows the word's own reading of a character, not every reading", async () => {
    vi.mocked(searchWord).mockResolvedValue([
      makeWord(12, '行', 'xing2', 'to walk'),
      makeWord(13, '行', 'hang2', 'row'),
    ]);
    render([makeWord(3, '银行', 'yin2 hang2', 'bank')]);
    const row = screen.getByRole('button', { name: /^行/ });
    expect(await within(row).findByText('to walk · row')).toBeInTheDocument();
    expect(within(row).getByText('háng')).toBeInTheDocument();
  });

  it('a tap on a character opens it, with no breakdown before the trace', async () => {
    const user = userEvent.setup();
    render([diannao]);
    const row = screen.getByRole('button', { name: /^电/ });
    expect(row).toHaveAttribute('aria-expanded', 'false');

    await user.click(row);

    expect(row).toHaveAttribute('aria-expanded', 'true');
    expect(screen.queryByText('Parts')).not.toBeInTheDocument();
    expect(screen.queryByTestId('breakdown-电')).not.toBeInTheDocument();
    expect(breakdownOf).not.toHaveBeenCalled();
  });
});

describe('NewWords — Understand: the example sentence', () => {
  // A role query walks the whole step on each retry, which outlasted the
  // 1 s default on CI. The label query is cheap; the selector keeps it to the group.
  const example = () =>
    screen.findByLabelText('Example', { selector: '[role="group"]' }, { timeout: 5000 });

  it('shows the intro sentence of the word, the word highlighted, and its English', async () => {
    localStorage.setItem('charSet', 'simp');
    vi.mocked(getSegmentedSentence).mockResolvedValue(diannaoSentence);
    render([diannao]);

    const block = await example();
    expect(getSegmentedSentence).toHaveBeenCalledWith('电脑', 'simp');
    expect(within(block).getByText('电脑', { selector: 'mark' })).toBeInTheDocument();
    expect(block).toHaveTextContent('我的电脑很新。');
    expect(within(block).getByText('My computer is new.')).toBeInTheDocument();
  });

  it('shows the traditional text when the learner reads traditional', async () => {
    localStorage.setItem('charSet', 'trad');
    vi.mocked(getSegmentedSentence).mockResolvedValue({
      ...diannaoSentence,
      sentence: {
        ...diannaoSentence.sentence,
        chinese: { ...diannaoSentence.sentence.chinese, sentence: '我的電腦很新。' },
      },
    });
    render([{ ...diannao, trad: '電腦' }]);

    const block = await example();
    expect(getSegmentedSentence).toHaveBeenCalledWith('电脑', 'trad');
    expect(within(block).getByText('電腦', { selector: 'mark' })).toBeInTheDocument();
    expect(block).toHaveTextContent('我的電腦很新。');
  });

  it('a tap on a word of the sentence speaks it and opens its meaning', async () => {
    const user = userEvent.setup();
    localStorage.setItem('charSet', 'simp');
    localStorage.setItem('useSound', 'false');
    vi.mocked(getSegmentedSentence).mockResolvedValue(diannaoSentence);
    render([diannao]);
    const block = await example();

    // The word under study is the word card's; only the other words open.
    expect(
      within(block).queryByRole('button', { name: '电脑: show meaning' }),
    ).not.toBeInTheDocument();
    await user.click(within(block).getByRole('button', { name: '新: show meaning' }));

    expect(ttsService.speak).toHaveBeenCalledWith('新', expect.anything());
    expect(document.querySelector('[role="dialog"]')).not.toBeInTheDocument();
    const panel = within(block).getByRole('group', { name: '新' });
    expect(within(panel).getByText('xīn')).toBeInTheDocument();
    expect(within(panel).getByText('new · fresh')).toBeInTheDocument();
    expect(within(panel).queryByRole('button', { name: 'Add to list' })).not.toBeInTheDocument();

    vi.mocked(ttsService.speak).mockClear();
    await user.click(within(panel).getByRole('button', { name: 'Play pronunciation' }));
    expect(ttsService.speak).toHaveBeenCalledWith('新', expect.anything());

    await user.click(within(block).getByRole('button', { name: '我的: show meaning' }));
    expect(within(block).queryByRole('group', { name: '新' })).not.toBeInTheDocument();
    expect(within(block).getByRole('group', { name: '我的' })).toBeInTheDocument();

    await user.click(within(block).getByRole('button', { name: '我的: show meaning' }));
    expect(within(block).queryByRole('group', { name: '我的' })).not.toBeInTheDocument();
  });

  it('the play button reads the sentence aloud', async () => {
    const user = userEvent.setup();
    localStorage.setItem('charSet', 'simp');
    localStorage.setItem('useSound', 'false');
    vi.mocked(getSegmentedSentence).mockResolvedValue(diannaoSentence);
    render([diannao]);

    await user.click(within(await example()).getByRole('button', { name: 'Play sentence' }));

    expect(ttsService.speak).toHaveBeenCalledWith('我的电脑很新。', expect.anything());
  });

  it('shows no block and no message for a word with no sentence', async () => {
    render([diannao]);
    expect(getSegmentedSentence).toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByText('Example')).not.toBeInTheDocument());
    expect(screen.queryByRole('status', { name: 'Loading example' })).not.toBeInTheDocument();
    expect(screen.getByText('Characters')).toBeInTheDocument();
  });

  it('shows no block and no error when the fetch fails', async () => {
    vi.mocked(getSegmentedSentence).mockRejectedValue(new Error('offline'));
    render([diannao]);
    await waitFor(() => expect(screen.queryByText('Example')).not.toBeInTheDocument());
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  });
});

describe('NewWords — Speak', () => {
  const toSpeak = async (user: ReturnType<typeof userEvent.setup>) =>
    user.click(screen.getByRole('button', { name: 'Continue' }));

  it('Continue opens Write before the learner says anything (#443)', async () => {
    const user = userEvent.setup();
    render([diannao]);
    await toSpeak(user);
    expect(screen.queryByRole('button', { name: 'Skip' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(currentStep()).toBe('Write');
  });

  it('shows each heard syllable and "Well said" for a match', async () => {
    const user = userEvent.setup();
    render([diannao]);
    await toSpeak(user);

    await user.click(screen.getByRole('button', { name: 'Record speech' }));
    expect(screen.getByText('Listening…')).toBeInTheDocument();
    act(() => {
      recognizer.result({ results: [Object.assign([{ transcript: '电脑' }], { isFinal: true })] });
      recognizer.end();
    });

    expect(screen.getByText('Heard')).toBeInTheDocument();
    expect(screen.getByText('Well said')).toBeInTheDocument();
    expect(playSuccess).toHaveBeenCalledTimes(1);
  });

  it('says "Check the tones" when only a tone is wrong', async () => {
    const user = userEvent.setup();
    render([diannao]);
    await toSpeak(user);

    await user.click(screen.getByRole('button', { name: 'Record speech' }));
    act(() => {
      recognizer.result({ results: [Object.assign([{ transcript: '电挠' }], { isFinal: true })] });
      recognizer.end();
    });

    expect(screen.getByText('Check the tones')).toBeInTheDocument();
    expect(screen.getByText('náo')).toBeInTheDocument();
    expect(playSuccess).not.toHaveBeenCalled();
  });

  it('says it heard nothing when the recognizer ends without a result', async () => {
    const user = userEvent.setup();
    render([diannao]);
    await toSpeak(user);

    await user.click(screen.getByRole('button', { name: 'Record speech' }));
    act(() => recognizer.end());

    expect(screen.getByText('Heard nothing. Try again.')).toBeInTheDocument();
  });

  it('turns the microphone off without speech input', async () => {
    const user = userEvent.setup();
    render([diannao], vi.fn(), false);
    await toSpeak(user);

    expect(screen.getByText('Speech input is not available')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Record speech' })).toBeDisabled();
  });
});

describe('NewWords — Write', () => {
  // A traced character flashes for a second before the next one.
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => vi.useRealTimers());

  const toWrite = async (user: ReturnType<typeof userEvent.setup>) =>
    user.click(screen.getByRole('button', { name: 'Write' }));

  it('traces each character in turn, then Next word opens the next word', async () => {
    const user = userEvent.setup();
    render([diannao, xiuxi]);
    await toWrite(user);

    expect(screen.getByRole('img', { name: 'Trace 电 here' })).toBeInTheDocument();

    expect(playSuccess).not.toHaveBeenCalled();
    act(() => completeTrace());
    // Each traced character plays the success sound as it flashes.
    expect(playSuccess).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('img', { name: 'Trace 电 here' })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByRole('img', { name: 'Trace 脑 here' })).toBeInTheDocument();

    act(() => completeTrace());
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText('Traced')).toBeInTheDocument();
    expect(playSuccess).toHaveBeenCalledTimes(2);

    await user.click(screen.getByRole('button', { name: 'Next word' }));
    expect(screen.getByText('2 / 2')).toBeInTheDocument();
    expect(currentStep()).toBe('Understand');
  });

  it('shows no breakdown before the trace ends', async () => {
    const user = userEvent.setup();
    render([diannao]);
    await toWrite(user);

    act(() => completeTrace());
    act(() => vi.advanceTimersByTime(1000));

    expect(screen.getByRole('img', { name: 'Trace 脑 here' })).toBeInTheDocument();
    expect(screen.queryByTestId('breakdown-电')).not.toBeInTheDocument();
    expect(breakdownOf).not.toHaveBeenCalled();
  });

  it('shows the breakdown of each character after the trace, with drill-down', async () => {
    const user = userEvent.setup();
    render([diannao]);
    await toWrite(user);
    act(() => completeTrace());
    act(() => vi.advanceTimersByTime(1000));
    act(() => completeTrace());
    act(() => vi.advanceTimersByTime(1000));

    expect(await screen.findByTestId('breakdown-电')).toBeInTheDocument();
    const nao = await screen.findByTestId('breakdown-脑');

    await user.click(within(nao).getByRole('button', { name: '㐫' }));
    expect(within(nao).getByRole('button', { name: '凶' })).toBeInTheDocument();

    await user.click(within(nao).getByRole('button', { name: '凶' }));
    expect(within(nao).getByTestId('part-line')).toHaveTextContent('fierce');
  });

  it('shows one breakdown for a character the word repeats', async () => {
    const user = userEvent.setup();
    vi.mocked(breakdownOf).mockResolvedValue({ c: '妈', p: [{ c: '女', s: [0], l: 'woman' }] });
    vi.mocked(loadCharData).mockImplementation((_, onLoad) => onLoad({ strokes: ['M0 0'] }));
    render([makeWord(4, '妈妈', 'ma1 ma5', 'mum')]);
    await toWrite(user);
    act(() => completeTrace());
    act(() => vi.advanceTimersByTime(1000));
    act(() => completeTrace());
    act(() => vi.advanceTimersByTime(1000));

    expect(await screen.findAllByTestId('breakdown-妈')).toHaveLength(1);
  });

  it('keeps a traced word traced after a jump to another step', async () => {
    const user = userEvent.setup();
    render([diannao, xiuxi]);
    await toWrite(user);
    act(() => completeTrace());
    act(() => vi.advanceTimersByTime(1000));
    act(() => completeTrace());
    act(() => vi.advanceTimersByTime(1000));

    await user.click(screen.getByRole('button', { name: 'Understand' }));
    await toWrite(user);

    expect(screen.getByText('Traced')).toBeInTheDocument();
    expect(await screen.findByTestId('breakdown-电')).toBeInTheDocument();
  });

  it('Start test on the last word starts the test, traced or not', async () => {
    const user = userEvent.setup();
    const startTest = vi.fn();
    render([diannao], startTest);
    await toWrite(user);

    await user.click(screen.getByRole('button', { name: 'Start test' }));
    expect(startTest).toHaveBeenCalledTimes(1);
  });
});

describe('NewWords — Skip to test', () => {
  it('ends the introduction from any step', async () => {
    const user = userEvent.setup();
    const startTest = vi.fn();
    render([diannao, xiuxi], startTest);

    await user.click(screen.getByRole('button', { name: 'Skip to test' }));
    expect(startTest).toHaveBeenCalledTimes(1);
  });
});
