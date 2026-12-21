import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../../firebase/config', () => ({
  auth: {},
  db: {},
  functions: {},
  analytics: null,
}));
vi.mock('howler', () => ({ Howl: vi.fn(), Howler: { ctx: null } }));
// The audio ends at once, as a short clip does.
vi.mock('../../services/ttsService', () => ({
  speak: vi.fn((_text: string, options?: { onEnd?: () => void }) => options?.onEnd?.()),
  prefetch: vi.fn(),
  stopAll: vi.fn(),
}));
vi.mock('../../services/sentenceTabsService', async () => {
  const actual = await vi.importActual<Record<string, unknown>>(
    '../../services/sentenceTabsService',
  );
  return { ...actual, loadQueueData: vi.fn() };
});
vi.mock('../../services/sentencePracticeService', () => ({
  saveGrade: vi.fn().mockResolvedValue(undefined),
  loadPractice: vi.fn(),
}));
vi.mock('../../services/sentenceService', () => ({
  getSegmentedSentence: vi.fn(),
  forgetPendingSentenceFiles: vi.fn(),
}));
vi.mock('../../services/dictionaryService', () => ({ searchWord: vi.fn() }));
vi.mock('../../services/wordService', async () => {
  const actual = await vi.importActual<Record<string, unknown>>('../../services/wordService');
  return { ...actual, addWordToList: vi.fn() };
});
vi.mock('../../services/analyticsService', () => ({ trackFeatureUsage: vi.fn() }));
vi.mock('../../services/errorReporting', () => ({ reportError: vi.fn() }));
vi.mock('../../utils/soundEffects', () => ({ playSuccess: vi.fn() }));
// The real conversion, which a test can hold back to type during it.
vi.mock('../../utils/charSet', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../utils/charSet')>();
  return { ...actual, toCharSet: vi.fn(actual.toCharSet) };
});

import SentencePractice from './SentencePractice';
import { FocusModeProvider } from '../../components/Layout/focusMode';
import { renderWithProviders, authenticatedState, createTestStore } from '../../test/utils';
import { loadQueueData } from '../../services/sentenceTabsService';
import { saveGrade } from '../../services/sentencePracticeService';
import { forgetPendingSentenceFiles, getSegmentedSentence } from '../../services/sentenceService';
import { LOAD_SLOW_MS, LOAD_TIMEOUT_MS } from '../../services/loadTracker';
import { toCharSet } from '../../utils/charSet';
import { playSuccess } from '../../utils/soundEffects';
import * as ttsService from '../../services/ttsService';
import { searchWord } from '../../services/dictionaryService';
import { addWordToList } from '../../services/wordService';
import { makeDirections } from '../../utils/directions';
import { Word } from '../../types/models';
import { copy } from '../../copy';
import { PracticeByWord } from '../../utils/sentenceQueue';

const inDays = (days: number): string => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`;
};

const word = (id: number, simp: string, level = 3): Word => ({
  id,
  simp,
  trad: simp,
  pinyin: '',
  meaning: '',
  level,
  due_date: inDays(10),
  directions: makeDirections(level, inDays(10)),
});

const STUDY = word(1, '学习');
const READ = word(2, '看书');

/** The answer box after a match: the box after the "Your answer" label. */
const matchedAnswer = () => screen.getByText('Your answer').nextElementSibling as HTMLElement;

/** The Chinese of the answer box after a match, without the pinyin over it. */
const hanziOf = (box: HTMLElement) => {
  const words = box.querySelector('[lang="zh"]');
  return Array.from(words?.querySelectorAll('[lang="zh-Latn"]') ?? []).reduce(
    (text, pinyin) => text.replace(pinyin.textContent ?? '', ''),
    words?.textContent ?? '',
  );
};

/** The distractors of each sentence of the Comprehend tab (#601). */
const DISTRACTORS = [
  { id: 'd1', english: 'I teach Chinese.' },
  { id: 'd2', english: 'I speak Chinese.' },
  { id: 'd3', english: 'I forgot my Chinese.' },
];

/** The four options of a Comprehend task, in screen order. */
const optionButtons = () =>
  within(screen.getByRole('group', { name: 'Options' })).getAllByRole('button');

/** The option that is the English of the sentence. */
const rightOption = () =>
  optionButtons().find((button) => !DISTRACTORS.some((d) => d.english === button.textContent))!;

/** A sentence of the files: 我学习中文。 with 学习 as the target. */
const sentenceOf = (target: string, id: string) => ({
  sentence: {
    id,
    chinese: {
      sentence: `我${target}中文。`,
      simplified: `我${target}中文。`,
      highlight: [[1, 1 + target.length]],
      segments: [
        { s: '我', t: '我', p: 'wǒ', e: 'I; me' },
        { s: target, t: target, p: 'xué xí', e: 'to study' },
        { s: '中文', t: '中文', p: 'Zhōng wén', e: 'Chinese' },
        { s: '。', t: '。', p: '', e: '' },
      ],
      targetIndex: 1,
    },
    english: { sentence: `I ${target} Chinese.`, highlight: [] },
    distractors: DISTRACTORS,
  },
  totalCount: 1,
});

/** A traditional sentence: pinyin-pro misreads 蘋 as "pín" (#492). */
const traditionalSentence = (id: string) => ({
  sentence: {
    id,
    chinese: {
      sentence: '我的蘋果沒了。',
      simplified: '我的苹果没了。',
      highlight: [[2, 4]],
      segments: [
        { s: '我', t: '我', p: 'wǒ', e: 'I; me' },
        { s: '的', t: '的', p: 'de', e: 'of' },
        { s: '苹果', t: '蘋果', p: 'píng guǒ', e: 'apple' },
        { s: '没', t: '沒', p: 'méi', e: 'not have' },
        { s: '了', t: '了', p: 'le', e: 'completed action marker' },
        { s: '。', t: '。', p: '', e: '' },
      ],
      targetIndex: 2,
    },
    english: { sentence: 'My apple is gone.', highlight: [] },
    distractors: DISTRACTORS,
  },
  totalCount: 1,
});

function setQueue(words: Word[], practice: PracticeByWord = {}) {
  vi.mocked(loadQueueData).mockResolvedValue({
    words,
    practice,
    index: Object.fromEntries(
      words.map((w) => [w.simp, { comprehend: `s-${w.simp}`, compose: `s-${w.simp}` }]),
    ),
  });
}

function renderTab(
  tab: 'comprehend' | 'compose',
  sound = true,
  setFocused: (focused: boolean) => void = () => {},
) {
  const state = authenticatedState('user-1');
  const store = createTestStore({
    ...state,
    settings: { speechAvailable: sound, synthAvailable: sound },
  });
  return renderWithProviders(
    <FocusModeProvider value={setFocused}>
      <SentencePractice tab={tab} />
    </FocusModeProvider>,
    { store },
  );
}

beforeEach(() => {
  localStorage.clear();
  vi.mocked(saveGrade).mockClear();
  vi.mocked(playSuccess).mockClear();
  vi.mocked(ttsService.speak).mockClear();
  vi.mocked(ttsService.prefetch).mockClear();
  vi.mocked(getSegmentedSentence).mockImplementation(async (simp, _charSet, id) =>
    sentenceOf(simp, id ?? 'none'),
  );
});

describe('the Comprehend tab', () => {
  it('plays the sentence with the Chinese hidden, and shows the text on request', async () => {
    const user = userEvent.setup();
    setQueue([STUDY]);
    renderTab('comprehend');

    expect(await screen.findByRole('button', { name: 'Play sentence' })).toBeInTheDocument();
    expect(ttsService.speak).toHaveBeenCalledWith('我学习中文。', expect.anything());
    expect(screen.queryByRole('button', { name: '中文: show meaning' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Show text' }));
    expect(screen.getByRole('button', { name: '中文: show meaning' })).toBeInTheDocument();
  });

  it('fetches the audio of the next sentence while the learner hears this one', async () => {
    setQueue([STUDY, READ]);
    renderTab('comprehend');

    await screen.findByRole('button', { name: 'Play sentence' });
    const played = vi.mocked(ttsService.speak).mock.calls[0][0];
    const next = played === '我学习中文。' ? '我看书中文。' : '我学习中文。';
    await waitFor(() => expect(ttsService.prefetch).toHaveBeenCalledWith(next, 1.0));
  });

  it('fetches no audio ahead with sound off', async () => {
    setQueue([STUDY, READ]);
    renderTab('comprehend', false);

    await screen.findByRole('button', { name: '中文: show meaning' });
    expect(ttsService.prefetch).not.toHaveBeenCalled();
  });

  it('shows the Chinese at once with sound off', async () => {
    setQueue([STUDY]);
    renderTab('comprehend', false);

    expect(await screen.findByRole('button', { name: '中文: show meaning' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Play sentence' })).not.toBeInTheDocument();
  });

  it('shows four options in place of a reveal', async () => {
    setQueue([STUDY]);
    renderTab('comprehend', false);

    await screen.findByRole('button', { name: '中文: show meaning' });
    expect(
      optionButtons()
        .map((button) => button.textContent)
        .sort(),
    ).toEqual(['I forgot my Chinese.', 'I speak Chinese.', 'I teach Chinese.', 'I 学习 Chinese.']);
    expect(screen.queryByRole('button', { name: 'Show English' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Right' })).not.toBeInTheDocument();
  });

  it('locks the target word until the pick, which shows the pinyin', async () => {
    const user = userEvent.setup();
    setQueue([STUDY]);
    renderTab('comprehend', false);

    await screen.findByRole('button', { name: '中文: show meaning' });
    expect(screen.queryByRole('button', { name: '学习: show meaning' })).not.toBeInTheDocument();
    expect(screen.queryByText(/wǒ xué xí/)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'I 学习 Chinese.' }));

    expect(screen.getByRole('status')).toHaveTextContent('Right');
    expect(screen.getByText(/wǒ xué xí/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '学习: show meaning' })).toBeInTheDocument();
  });

  it.each([
    ['sound on', true],
    ['sound off', false],
  ])('names the word above the card only after the pick, with %s', async (_mode, sound) => {
    const user = userEvent.setup();
    setQueue([STUDY]);
    renderTab('comprehend', sound);

    await screen.findByRole('group', { name: 'Options' });
    expect(screen.queryByText(/Sentence with/)).not.toBeInTheDocument();
    // With sound off the sentence shows the word; nothing outside it may.
    const outsideSentence = screen.queryAllByText('学习').filter((el) => !el.closest('p'));
    expect(outsideSentence).toHaveLength(0);

    await user.click(screen.getByRole('button', { name: 'I speak Chinese.' }));

    expect(screen.getByText(/Sentence with/)).toHaveTextContent('Sentence with 学习');
  });

  it('reads the pinyin of a traditional sentence from its simplified text', async () => {
    const user = userEvent.setup();
    vi.mocked(getSegmentedSentence).mockImplementation(async (_simp, _charSet, id) =>
      traditionalSentence(id ?? 'none'),
    );
    setQueue([STUDY]);
    renderTab('comprehend', false);

    await user.click(await screen.findByRole('button', { name: 'My apple is gone.' }));

    expect(screen.getByText('wǒ de píng guǒ méi le。')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '沒: show meaning' })).toBeInTheDocument();
  });

  it('saves the first pick as the grade, with the options in screen order and the lookups', async () => {
    const user = userEvent.setup();
    setQueue([STUDY]);
    renderTab('comprehend');

    await user.click(await screen.findByRole('button', { name: 'Show text' }));
    await user.click(screen.getByRole('button', { name: '中文: show meaning' }));
    // A tap that closes the panel is no lookup.
    await user.click(screen.getByRole('button', { name: '中文: show meaning' }));
    const order = optionButtons().map((button) => button.textContent);
    await user.click(screen.getByRole('button', { name: 'I speak Chinese.' }));
    // A lookup after the pick does not count.
    await user.click(screen.getByRole('button', { name: '中文: show meaning' }));

    const idOf: Record<string, string> = {
      'I 学习 Chinese.': 's-学习',
      'I teach Chinese.': 'd1',
      'I speak Chinese.': 'd2',
      'I forgot my Chinese.': 'd3',
    };
    expect(saveGrade).toHaveBeenCalledTimes(1);
    expect(saveGrade).toHaveBeenCalledWith(
      'user-1',
      expect.objectContaining({
        wordId: 1,
        sentenceId: 's-学习',
        tab: 'comprehend',
        grade: 'wrong',
        mode: 'audio',
        revealed: true,
        lookups: 1,
        options: order.map((text) => idOf[text ?? '']),
        picked: 'd2',
      }),
    );
  });

  it('shows the right option after a wrong pick, and a second tap changes nothing', async () => {
    const user = userEvent.setup();
    setQueue([STUDY]);
    renderTab('comprehend', false);

    await user.click(await screen.findByRole('button', { name: 'I teach Chinese.' }));

    expect(screen.getByRole('status')).toHaveTextContent('Wrong');
    expect(screen.getByRole('button', { name: 'I teach Chinese.' })).toHaveAccessibleDescription(
      'Your pick',
    );
    expect(screen.getByRole('button', { name: 'I 学习 Chinese.' })).toHaveAccessibleDescription(
      'Answer',
    );

    await user.click(screen.getByRole('button', { name: 'I 学习 Chinese.' }));
    expect(saveGrade).toHaveBeenCalledTimes(1);
    expect(saveGrade).toHaveBeenCalledWith('user-1', expect.objectContaining({ grade: 'wrong' }));
    expect(screen.getByRole('status')).toHaveTextContent('Wrong');
    expect(playSuccess).not.toHaveBeenCalled();
  });

  it('plays the success sound on a right pick', async () => {
    const user = userEvent.setup();
    setQueue([STUDY]);
    renderTab('comprehend', false);

    await user.click(await screen.findByRole('button', { name: 'I 学习 Chinese.' }));

    expect(saveGrade).toHaveBeenCalledWith('user-1', expect.objectContaining({ grade: 'right' }));
    expect(playSuccess).toHaveBeenCalledTimes(1);
  });

  it('offers no report of a single option', async () => {
    const user = userEvent.setup();
    setQueue([STUDY]);
    renderTab('comprehend', false);

    await screen.findByRole('group', { name: 'Options' });
    expect(screen.queryByRole('button', { name: /Report option/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'I 学习 Chinese.' }));
    expect(screen.queryByRole('button', { name: /Report option/ })).not.toBeInTheDocument();
  });

  it('leaves out a word whose sentence has no options left', async () => {
    vi.mocked(getSegmentedSentence).mockImplementation(async (simp, _charSet, id) => {
      const found = sentenceOf(simp, id ?? 'none');
      return simp === '学习'
        ? { ...found, sentence: { ...found.sentence, distractors: [] } }
        : found;
    });
    setQueue([STUDY, READ]);
    renderTab('comprehend', false);

    expect(await screen.findByRole('button', { name: 'I 看书 Chinese.' })).toBeInTheDocument();
  });

  it('shows the meaning of a tapped word under the sentence, one word at a time', async () => {
    const user = userEvent.setup();
    setQueue([STUDY]);
    renderTab('comprehend', false);

    await user.click(await screen.findByRole('button', { name: '中文: show meaning' }));
    expect(document.querySelector('[role="dialog"]')).not.toBeInTheDocument();
    const panel = screen.getByRole('group', { name: '中文' });
    expect(within(panel).getByText('Zhōng wén')).toBeInTheDocument();
    expect(within(panel).getByText('Chinese')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '我: show meaning' }));
    expect(screen.queryByRole('group', { name: '中文' })).not.toBeInTheDocument();
    expect(
      within(screen.getByRole('group', { name: '我' })).getByText('I · me'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '我: show meaning' }));
    expect(screen.queryByRole('group', { name: '我' })).not.toBeInTheDocument();
  });

  it('plays a word from its panel, and adds it to the list', async () => {
    const user = userEvent.setup();
    vi.mocked(searchWord).mockResolvedValue([
      { id: 7, simp: '中文', trad: '中文', pinyin: 'zhong1 wen2', meaning: 'Chinese' } as Word,
    ]);
    vi.mocked(addWordToList).mockResolvedValue(null);
    setQueue([STUDY]);
    renderTab('comprehend', false);

    await user.click(await screen.findByRole('button', { name: '中文: show meaning' }));
    const panel = screen.getByRole('group', { name: '中文' });
    await user.click(within(panel).getByRole('button', { name: 'Play pronunciation' }));
    expect(ttsService.speak).toHaveBeenCalledWith('中文', expect.anything());

    await user.click(within(panel).getByRole('button', { name: 'Add to list' }));
    expect(await within(panel).findByRole('button', { name: 'Added' })).toBeDisabled();
    expect(addWordToList).toHaveBeenCalledWith(
      'user-1',
      expect.objectContaining({ id: 7 }),
      expect.anything(),
    );
  });

  it('runs a set of the size of the setting, then offers more', async () => {
    const user = userEvent.setup();
    localStorage.setItem('comprehendPerSet', '1');
    setQueue([STUDY, READ]);
    renderTab('comprehend', false);

    expect(await screen.findByText('1 / 1')).toBeInTheDocument();
    await user.click(rightOption());
    await user.click(screen.getByRole('button', { name: 'Next' }));

    expect(await screen.findByText('1 right · 0 wrong')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Practise more' }));

    // The word just graded right goes to the end, so the next set starts with the other.
    expect(await screen.findByRole('button', { name: 'I 看书 Chinese.' })).toBeInTheDocument();
  });

  it('keeps focus mode on for the finish screen', async () => {
    const user = userEvent.setup();
    const setFocused = vi.fn();
    localStorage.setItem('comprehendPerSet', '1');
    setQueue([STUDY, READ]);
    renderTab('comprehend', false, setFocused);

    await screen.findByRole('group', { name: 'Options' });
    await user.click(rightOption());
    await user.click(screen.getByRole('button', { name: 'Next' }));

    expect(await screen.findByRole('button', { name: 'Back to Dashboard' })).toBeInTheDocument();
    expect(setFocused).toHaveBeenLastCalledWith(true);
  });

  it('says there is nothing to practise, with a link to Study', async () => {
    const setFocused = vi.fn();
    setQueue([word(1, '学习', 1)]);
    renderTab('comprehend', true, setFocused);

    expect(await screen.findByText('Nothing to practise')).toBeInTheDocument();
    // The empty state keeps the navigation of the app.
    expect(setFocused).toHaveBeenLastCalledWith(false);
    expect(screen.getByRole('link', { name: 'Go to Study' })).toHaveAttribute(
      'href',
      '/test-words',
    );
  });
});

describe('the Compose tab', () => {
  it('needs an answer before the reveal', async () => {
    const user = userEvent.setup();
    setQueue([STUDY]);
    renderTab('compose', false);

    const check = await screen.findByRole('button', { name: 'Check' });
    expect(screen.getByText('I')).toBeInTheDocument();
    expect(check).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Record speech' })).not.toBeInTheDocument();

    await user.type(screen.getByLabelText('Your answer'), '我学习');
    expect(check).toBeEnabled();
  });

  /** Type an answer into the input, in place of its text, and check it. */
  const attempt = async (user: ReturnType<typeof userEvent.setup>, text: string) => {
    const input = await screen.findByLabelText('Your answer');
    await user.clear(input);
    await user.type(input, text);
    await user.click(screen.getByRole('button', { name: 'Check' }));
  };

  it('reveals a first-attempt match, and saves it right', async () => {
    const user = userEvent.setup();
    setQueue([STUDY]);
    renderTab('compose');

    await screen.findByLabelText('Your answer');
    expect(screen.queryByRole('button', { name: 'Give up' })).not.toBeInTheDocument();
    await attempt(user, '我学习中文');

    // The screen keeps its layout: the answer shows the pinyin over each word.
    expect(await screen.findByText('Right')).toBeInTheDocument();
    expect(screen.getByText('I 学习 Chinese.')).toBeInTheDocument();
    expect(screen.queryByText('Original')).not.toBeInTheDocument();
    const answer = matchedAnswer();
    expect(hanziOf(answer)).toBe('我学习中文。');
    expect(within(answer).getByText('xué xí')).toBeInTheDocument();
    expect(within(answer).getByText('wǒ')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Report sentence' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Right' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Wrong' })).not.toBeInTheDocument();

    expect(saveGrade).toHaveBeenCalledTimes(1);
    expect(saveGrade).toHaveBeenCalledWith(
      'user-1',
      expect.objectContaining({
        wordId: 1,
        tab: 'compose',
        grade: 'right',
        mode: 'audio',
        gaveUp: false,
        lookups: 0,
        attempts: [{ answer: '我学习中文', answerMs: expect.any(Number), lookups: 0 }],
      }),
    );

    expect(playSuccess).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByText(/1 right/)).toBeInTheDocument();
    expect(saveGrade).toHaveBeenCalledTimes(1);
  });

  it('ignores punctuation and spaces in the compare', async () => {
    const user = userEvent.setup();
    setQueue([STUDY]);
    renderTab('compose', false);

    await attempt(user, '我 学习, 中文!');

    expect(await screen.findByText('Right')).toBeInTheDocument();
    expect(saveGrade).toHaveBeenCalledWith('user-1', expect.objectContaining({ grade: 'right' }));
  });

  it('marks a wrong attempt, keeps its text in the input, and saves nothing', async () => {
    const user = userEvent.setup();
    localStorage.setItem('charSet', 'simp');
    setQueue([STUDY]);
    renderTab('compose', false);

    await attempt(user, '学习我在中文');

    const marks = await screen.findByRole('group', { name: 'Last attempt' });
    expect(within(marks).getByLabelText('学: placed')).toBeInTheDocument();
    expect(within(marks).getByLabelText('我: misplaced')).toBeInTheDocument();
    expect(within(marks).getByLabelText('在: extra')).toBeInTheDocument();
    expect(screen.getByLabelText('Your answer')).toHaveValue('学习我在中文');
    expect(screen.queryByText('Original')).not.toBeInTheDocument();
    expect(saveGrade).not.toHaveBeenCalled();
    expect(playSuccess).not.toHaveBeenCalled();

    // Only the latest attempt shows its marks. A gap marks missing characters,
    // and does not show them.
    await attempt(user, '学习中');
    await waitFor(() =>
      expect(
        within(screen.getByRole('group', { name: 'Last attempt' })).getAllByLabelText('Missing'),
      ).toHaveLength(2),
    );
    for (const gap of screen.getAllByLabelText('Missing')) expect(gap).toHaveTextContent('');
    expect(screen.queryByLabelText('我: misplaced')).not.toBeInTheDocument();
  });

  it('saves a later match wrong, with each attempt and the lookups before it', async () => {
    const user = userEvent.setup();
    setQueue([STUDY]);
    renderTab('compose', false);

    await user.click(await screen.findByRole('button', { name: 'I: show Chinese' }));
    await attempt(user, '我在学习');
    await screen.findByRole('group', { name: 'Last attempt' });
    // The English words stay open to lookups on each attempt.
    await user.click(screen.getByRole('button', { name: 'Chinese.: show Chinese' }));
    await user.click(screen.getByRole('button', { name: 'I: show Chinese' }));
    await user.click(screen.getByRole('button', { name: 'I: show Chinese' }));
    await attempt(user, '我学习中文');

    expect(await screen.findByText('Right on attempt 2')).toBeInTheDocument();
    // The match plays the success sound, though the grade is wrong.
    expect(playSuccess).toHaveBeenCalledTimes(1);
    expect(saveGrade).toHaveBeenCalledTimes(1);
    expect(saveGrade).toHaveBeenCalledWith(
      'user-1',
      expect.objectContaining({
        grade: 'wrong',
        gaveUp: false,
        lookups: 3,
        attempts: [
          { answer: '我在学习', answerMs: expect.any(Number), lookups: 1 },
          { answer: '我学习中文', answerMs: expect.any(Number), lookups: 2 },
        ],
      }),
    );
  });

  it('offers Give up after a wrong attempt, which shows the reference and saves wrong', async () => {
    const user = userEvent.setup();
    setQueue([STUDY]);
    renderTab('compose', false);

    await attempt(user, '我在学习');
    await user.click(await screen.findByRole('button', { name: 'Give up' }));

    const answer = screen.getByText('Your answer').nextElementSibling as HTMLElement;
    expect(answer).toHaveTextContent('我在学习');
    const reference = screen.getByText('Original').nextElementSibling as HTMLElement;
    expect(reference).toHaveTextContent('我学习中文。');
    expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
    expect(saveGrade).toHaveBeenCalledWith(
      'user-1',
      expect.objectContaining({
        grade: 'wrong',
        gaveUp: true,
        attempts: [{ answer: '我在学习', answerMs: expect.any(Number), lookups: 0 }],
      }),
    );
  });

  it('plays the reference only on request', async () => {
    const user = userEvent.setup();
    setQueue([STUDY]);
    renderTab('compose');

    await attempt(user, '我学习中文');
    await screen.findByText('Right');
    expect(ttsService.speak).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Play sentence' }));
    expect(ttsService.speak).toHaveBeenCalledWith('我学习中文。', expect.anything());
  });

  it('offers no play button with sound off', async () => {
    const user = userEvent.setup();
    setQueue([STUDY]);
    renderTab('compose', false);

    await attempt(user, '我学习中文');
    expect(await screen.findByText('Right')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Play sentence' })).not.toBeInTheDocument();
  });

  it('reads the pinyin of a traditional sentence from its simplified text', async () => {
    const user = userEvent.setup();
    vi.mocked(getSegmentedSentence).mockImplementation(async (_simp, _charSet, id) =>
      traditionalSentence(id ?? 'none'),
    );
    setQueue([STUDY]);
    renderTab('compose', false);

    await attempt(user, '我的蘋果沒了');

    await screen.findByText('Right');
    const answer = matchedAnswer();
    expect(hanziOf(answer)).toBe('我的蘋果沒了。');
    expect(within(answer).getByText('píng guǒ')).toBeInTheDocument();
  });

  it('matches a simplified answer to a traditional reference', async () => {
    const user = userEvent.setup();
    vi.mocked(getSegmentedSentence).mockImplementation(async (_simp, _charSet, id) =>
      traditionalSentence(id ?? 'none'),
    );
    setQueue([STUDY]);
    renderTab('compose', false);

    await attempt(user, '我的苹果没了');

    expect(await screen.findByText('Right')).toBeInTheDocument();
    expect(saveGrade).toHaveBeenCalledWith('user-1', expect.objectContaining({ grade: 'right' }));
  });

  describe('with a spoken answer', () => {
    // The recognizer gives simplified text in each character set (#494).
    let recognizer: Record<string, (event?: unknown) => void> = {};
    const say = (transcript: string) =>
      act(() => {
        recognizer.result?.({ results: [Object.assign([{ transcript }], { isFinal: true })] });
        recognizer.end?.();
      });

    beforeEach(() => {
      recognizer = {};
      class FakeRecognition {
        lang = '';
        start = vi.fn(() => recognizer.audiostart?.());
        abort = vi.fn();
        addEventListener = (event: string, handler: (e?: unknown) => void) => {
          recognizer[event] = handler;
        };
      }
      (window as unknown as { webkitSpeechRecognition: unknown }).webkitSpeechRecognition =
        FakeRecognition;
    });

    const speakAnswer = async (charSet: 'simp' | 'trad', transcript: string) => {
      const user = userEvent.setup();
      localStorage.setItem('charSet', charSet);
      setQueue([{ ...STUDY, trad: '學習' }]);
      renderTab('compose');
      await user.click(await screen.findByRole('button', { name: 'Record speech' }));
      say(transcript);
      const check = screen.getByRole('button', { name: 'Check' });
      await waitFor(() => expect(check).toBeEnabled());
      // The recognized text goes into the input before the check.
      expect(screen.getByLabelText('Your answer')).not.toHaveValue('');
      await user.click(check);
      await screen.findByText('Right');
      return matchedAnswer();
    };

    it('logs a traditional answer for the traditional set', async () => {
      const answer = await speakAnswer('trad', '我学习中文');

      // The answer box shows the reference, in the set of the sentence file.
      expect(hanziOf(answer)).toBe('我学习中文。');
      expect(saveGrade).toHaveBeenCalledWith(
        'user-1',
        expect.objectContaining({
          grade: 'right',
          attempts: [expect.objectContaining({ answer: '我學習中文' })],
        }),
      );
    });

    it('keeps a typed answer when a conversion ends after it', async () => {
      const user = userEvent.setup();
      let convert: (text: string) => void = () => {};
      vi.mocked(toCharSet).mockImplementationOnce(
        () => new Promise((resolve) => (convert = resolve)),
      );
      setQueue([{ ...STUDY, trad: '學習' }]);
      renderTab('compose');
      await user.click(await screen.findByRole('button', { name: 'Record speech' }));
      say('我在学习');

      const input = screen.getByLabelText('Your answer');
      await user.type(input, '我學中文');
      await act(async () => convert('我在學習'));

      expect(input).toHaveValue('我學中文');
    });

    it('keeps the transcript unchanged for the simplified set', async () => {
      const answer = await speakAnswer('simp', '我学习中文');

      expect(hanziOf(answer)).toBe('我学习中文。');
      expect(saveGrade).toHaveBeenCalledWith(
        'user-1',
        expect.objectContaining({
          grade: 'right',
          attempts: [expect.objectContaining({ answer: '我学习中文' })],
        }),
      );
    });
  });

  describe('the cue', () => {
    /** 学习 with its pinyin and meaning, as the collection holds it. */
    const LEARN: Word = { ...STUDY, pinyin: 'xue2 xi2', meaning: 'to learn/to study' };
    /** The cue of the target: the box after the "Must use" label. */
    const cue = () => screen.getByText('Must use').nextElementSibling as HTMLElement;

    it('names the target by its pinyin and the first sense of its meaning, not its hanzi', async () => {
      setQueue([LEARN]);
      renderTab('compose', false);

      await screen.findByLabelText('Your answer');
      expect(within(cue()).getByText('xué xí')).toBeInTheDocument();
      expect(within(cue()).getByText('to learn')).toBeInTheDocument();
      expect(cue()).not.toHaveTextContent('学习');
    });

    it('uses the amended meaning of the learner', async () => {
      setQueue([{ ...LEARN, ammended_meaning: 'to study hard/to cram' }]);
      renderTab('compose', false);

      await screen.findByLabelText('Your answer');
      expect(within(cue()).getByText('to study hard')).toBeInTheDocument();
      expect(within(cue()).queryByText('to learn')).not.toBeInTheDocument();
    });

    it('gives the same cue in tile mode', async () => {
      const user = userEvent.setup();
      vi.mocked(getSegmentedSentence).mockImplementation(async (simp, _charSet, id) => {
        const found = sentenceOf(simp, id ?? 'none');
        return {
          ...found,
          sentence: { ...found.sentence, tiles: [{ text: '我', kind: 'answer' as const }] },
        };
      });
      setQueue([LEARN]);
      renderTab('compose', false);

      await user.click(await screen.findByRole('button', { name: 'Tiles' }));
      expect(within(cue()).getByText('xué xí')).toBeInTheDocument();
      expect(within(cue()).getByText('to learn')).toBeInTheDocument();
      expect(cue()).not.toHaveTextContent('学习');
    });

    it('shows the hanzi of the target after a match', async () => {
      const user = userEvent.setup();
      setQueue([LEARN]);
      renderTab('compose', false);

      await user.type(await screen.findByLabelText('Your answer'), '我学习中文');
      await user.click(screen.getByRole('button', { name: 'Check' }));

      await screen.findByText('Right');
      expect(cue()).toHaveTextContent('学习');
    });

    it('shows the hanzi of the target after Give up, in the reference', async () => {
      const user = userEvent.setup();
      setQueue([LEARN]);
      renderTab('compose', false);

      await user.type(await screen.findByLabelText('Your answer'), '我学中文');
      await user.click(screen.getByRole('button', { name: 'Check' }));
      await user.click(await screen.findByRole('button', { name: 'Give up' }));

      const reference = screen.getByText('Original').nextElementSibling as HTMLElement;
      expect(within(reference).getByText('学习')).toBeInTheDocument();
    });

    it('leaves the target out of the hint panel, and keeps the other words', async () => {
      const user = userEvent.setup();
      // The sentence holds the target twice: 我学习中文，你也学习。
      vi.mocked(getSegmentedSentence).mockResolvedValue({
        sentence: {
          id: 's-学习',
          chinese: {
            sentence: '我学习中文，你也学习。',
            simplified: '我学习中文，你也学习。',
            highlight: [[1, 3]],
            segments: [
              { s: '我', t: '我', p: 'wǒ', e: 'I; me' },
              { s: '学习', t: '学习', p: 'xué xí', e: 'to learn; to study' },
              { s: '中文', t: '中文', p: 'Zhōng wén', e: 'Chinese' },
              { s: '，', t: '，', p: '', e: '' },
              { s: '你', t: '你', p: 'nǐ', e: 'you' },
              { s: '也', t: '也', p: 'yě', e: 'also' },
              { s: '学习', t: '学习', p: 'xué xí', e: 'to learn; to study' },
              { s: '。', t: '。', p: '', e: '' },
            ],
            targetIndex: 1,
          },
          english: { sentence: 'I study Chinese, and you study too.', highlight: [] },
        },
        totalCount: 1,
      });
      setQueue([LEARN]);
      renderTab('compose', false);

      const [study] = await screen.findAllByRole('button', { name: 'study: show Chinese' });
      await user.click(study);
      expect(screen.getByText('No translation found')).toBeInTheDocument();
      expect(screen.queryByText('学习')).not.toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Chinese,: show Chinese' }));
      expect(screen.getByText('中文')).toBeInTheDocument();
      expect(screen.queryByText('学习')).not.toBeInTheDocument();
    });
  });

  describe('in tile mode', () => {
    // The answer tiles of 我学习中文。: the other segments whole, the target
    // one per character. Then the distractor tiles.
    const TILES = [
      { text: '我', kind: 'answer' },
      { text: '学', kind: 'answer' },
      { text: '习', kind: 'answer' },
      { text: '中文', kind: 'answer' },
      { text: '雪', kind: 'homophone' },
      { text: '字', kind: 'lookalike' },
      { text: '门', kind: 'common' },
      { text: '他', kind: 'word' },
      { text: '英文', kind: 'word' },
    ] as const;
    const withTiles = () =>
      vi.mocked(getSegmentedSentence).mockImplementation(async (simp, _charSet, id) => {
        const found = sentenceOf(simp, id ?? 'none');
        return { ...found, sentence: { ...found.sentence, tiles: [...TILES] } };
      });
    const tileButton = (char: string) =>
      within(screen.getByRole('group', { name: 'Tiles left' })).getByRole('button', {
        name: char,
      });
    /** Place the tiles of a text: a segment tile whole, else one character. */
    const placeTiles = async (user: ReturnType<typeof userEvent.setup>, text: string) => {
      let rest = text;
      while (rest) {
        const tile =
          TILES.find((t) => rest.startsWith(t.text) && t.text.length > 1)?.text ?? rest[0];
        await user.click(tileButton(tile));
        rest = rest.slice(tile.length);
      }
    };

    it('reveals a first-attempt match, saves it right, and saves the tiles shown', async () => {
      const user = userEvent.setup();
      withTiles();
      setQueue([STUDY]);
      renderTab('compose', false);

      await user.click(await screen.findByRole('button', { name: 'Tiles' }));
      // Tile mode gives no help: the English words open nothing.
      expect(screen.queryByRole('button', { name: 'I: show Chinese' })).not.toBeInTheDocument();
      expect(screen.queryByLabelText('Your answer')).not.toBeInTheDocument();
      const check = screen.getByRole('button', { name: 'Check' });

      await placeTiles(user, '我学习中文');
      await user.click(check);

      await screen.findByText('Right');
      expect(hanziOf(matchedAnswer())).toBe('我学习中文。');
      expect(screen.queryByRole('button', { name: 'Wrong' })).not.toBeInTheDocument();
      expect(saveGrade).toHaveBeenCalledTimes(1);
      const saved = vi.mocked(saveGrade).mock.calls[0][1];
      expect(saved).toMatchObject({
        tab: 'compose',
        grade: 'right',
        input: 'tiles',
        gaveUp: false,
        lookups: 0,
        attempts: [{ answer: '我学习中文', answerMs: expect.any(Number), lookups: 0 }],
      });
      // The tiles shown, each with its kind.
      const logged = 'tiles' in saved ? (saved.tiles ?? []) : [];
      expect([...logged].sort((a, b) => a.text.localeCompare(b.text))).toEqual(
        [...TILES].sort((a, b) => a.text.localeCompare(b.text)),
      );

      await user.click(screen.getByRole('button', { name: 'Next' }));
      expect(await screen.findByText(/1 right/)).toBeInTheDocument();
      expect(saveGrade).toHaveBeenCalledTimes(1);
    });

    it('marks the right characters in another order, keeps the placed tiles, and offers Give up', async () => {
      const user = userEvent.setup();
      localStorage.setItem('charSet', 'simp');
      withTiles();
      setQueue([STUDY]);
      renderTab('compose', false);

      await user.click(await screen.findByRole('button', { name: 'Tiles' }));
      await placeTiles(user, '学习我中文');
      await user.click(screen.getByRole('button', { name: 'Check' }));

      const marks = await screen.findByRole('group', { name: 'Last attempt' });
      expect(within(marks).getByLabelText('我: misplaced')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Remove 我' })).toBeInTheDocument();
      // The marks keep the segments of the tiles: 中文 is one box, 学 and 习 two.
      const box = (label: string) => within(marks).getByLabelText(label).parentElement;
      expect(box('中: placed')).toBe(box('文: placed'));
      expect(box('学: placed')).not.toBe(box('习: placed'));
      // One task has one input.
      expect(screen.queryByRole('button', { name: 'Free answer' })).not.toBeInTheDocument();
      expect(saveGrade).not.toHaveBeenCalled();

      await user.click(screen.getByRole('button', { name: 'Give up' }));
      expect(screen.getByText('Original')).toBeInTheDocument();
      expect(saveGrade).toHaveBeenCalledWith(
        'user-1',
        expect.objectContaining({
          grade: 'wrong',
          gaveUp: true,
          input: 'tiles',
          attempts: [expect.objectContaining({ answer: '学习我中文' })],
        }),
      );
    });

    it('saves a later tile match wrong', async () => {
      const user = userEvent.setup();
      withTiles();
      setQueue([STUDY]);
      renderTab('compose', false);

      await user.click(await screen.findByRole('button', { name: 'Tiles' }));
      await placeTiles(user, '学习我中文');
      await user.click(screen.getByRole('button', { name: 'Check' }));
      await screen.findByRole('group', { name: 'Last attempt' });
      await user.click(screen.getByRole('button', { name: 'Remove 我' }));
      // The tiles after it stay in place.
      await user.click(screen.getByRole('button', { name: 'Remove 学' }));
      await user.click(screen.getByRole('button', { name: 'Remove 习' }));
      await user.click(screen.getByRole('button', { name: 'Remove 中文' }));
      await placeTiles(user, '我学习中文');
      await user.click(screen.getByRole('button', { name: 'Check' }));

      expect(await screen.findByText('Right on attempt 2')).toBeInTheDocument();
      expect(saveGrade).toHaveBeenCalledWith(
        'user-1',
        expect.objectContaining({
          grade: 'wrong',
          gaveUp: false,
          attempts: [
            expect.objectContaining({ answer: '学习我中文' }),
            expect.objectContaining({ answer: '我学习中文' }),
          ],
        }),
      );
    });

    it('puts a placed tile back when the learner taps it', async () => {
      const user = userEvent.setup();
      withTiles();
      setQueue([STUDY]);
      renderTab('compose', false);

      await user.click(await screen.findByRole('button', { name: 'Tiles' }));
      await placeTiles(user, '我');
      await user.click(screen.getByRole('button', { name: 'Remove 我' }));

      expect(tileButton('我')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Remove 我' })).not.toBeInTheDocument();
    });

    it('moves a placed tile that the learner drags, and keeps it placed', async () => {
      const user = userEvent.setup();
      withTiles();
      setQueue([STUDY]);
      renderTab('compose', false);

      await user.click(await screen.findByRole('button', { name: 'Tiles' }));
      await placeTiles(user, '中文我学习');
      // jsdom gives each tile an empty box at 0, 0, so a drop to the right goes at the end.
      const dragged = screen.getByRole('button', { name: 'Remove 中文' });
      await user.pointer([
        { keys: '[MouseLeft>]', target: dragged, coords: { clientX: 0, clientY: 0 } },
        { target: dragged, coords: { clientX: 10, clientY: 0 } },
        { keys: '[/MouseLeft]', target: dragged, coords: { clientX: 10, clientY: 0 } },
      ]);

      expect(screen.getByRole('button', { name: 'Remove 中文' })).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Check' }));
      await screen.findByText('Right');
      expect(saveGrade).toHaveBeenCalledWith(
        'user-1',
        expect.objectContaining({
          grade: 'right',
          attempts: [expect.objectContaining({ answer: '我学习中文' })],
        }),
      );
    });

    it('puts a tile left that the learner drags into the slot under the drop', async () => {
      const user = userEvent.setup();
      withTiles();
      setQueue([STUDY]);
      renderTab('compose', false);

      await user.click(await screen.findByRole('button', { name: 'Tiles' }));
      await placeTiles(user, '学习中文');
      // jsdom gives each box an empty rect at 0, 0: a drop just left of 0 goes first.
      const dragged = tileButton('我');
      await user.pointer([
        { keys: '[MouseLeft>]', target: dragged, coords: { clientX: 0, clientY: 0 } },
        { target: dragged, coords: { clientX: -10, clientY: 0 } },
        { keys: '[/MouseLeft]', target: dragged, coords: { clientX: -10, clientY: 0 } },
      ]);

      expect(screen.getByRole('button', { name: 'Remove 我' })).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Check' }));
      await screen.findByText('Right');
      expect(saveGrade).toHaveBeenCalledWith(
        'user-1',
        expect.objectContaining({
          attempts: [expect.objectContaining({ answer: '我学习中文' })],
        }),
      );
    });

    it('leaves a tile left where it is after a drop outside the answer', async () => {
      const user = userEvent.setup();
      withTiles();
      setQueue([STUDY]);
      renderTab('compose', false);

      await user.click(await screen.findByRole('button', { name: 'Tiles' }));
      const dragged = tileButton('我');
      await user.pointer([
        { keys: '[MouseLeft>]', target: dragged, coords: { clientX: 0, clientY: 0 } },
        { target: dragged, coords: { clientX: 0, clientY: 300 } },
        { keys: '[/MouseLeft]', target: dragged, coords: { clientX: 0, clientY: 300 } },
      ]);

      expect(tileButton('我')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Remove 我' })).not.toBeInTheDocument();
    });

    it('lets a learner who is stuck check with no tile, then give up', async () => {
      const user = userEvent.setup();
      withTiles();
      setQueue([STUDY]);
      renderTab('compose', false);

      await user.click(await screen.findByRole('button', { name: 'Tiles' }));
      await user.click(screen.getByRole('button', { name: 'Check' }));
      await user.click(await screen.findByRole('button', { name: 'Give up' }));

      expect(saveGrade).toHaveBeenCalledWith(
        'user-1',
        expect.objectContaining({
          grade: 'wrong',
          gaveUp: true,
          input: 'tiles',
          attempts: [expect.objectContaining({ answer: '' })],
        }),
      );
    });

    it('keeps the choice between visits', async () => {
      const user = userEvent.setup();
      withTiles();
      setQueue([STUDY]);
      const first = renderTab('compose', false);
      await user.click(await screen.findByRole('button', { name: 'Tiles' }));
      first.unmount();

      renderTab('compose', false);
      expect(await screen.findByRole('group', { name: 'Tiles left' })).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Free answer' }));
      expect(screen.getByLabelText('Your answer')).toBeInTheDocument();
      expect(localStorage.getItem('composeInput')).toBe('free');
    });

    it('shows only the free answer for a sentence with no tiles', async () => {
      localStorage.setItem('composeInput', 'tiles');
      setQueue([STUDY]);
      renderTab('compose', false);

      expect(await screen.findByLabelText('Your answer')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Tiles' })).not.toBeInTheDocument();
    });

    it('logs the free answer by its attempts, with no tiles', async () => {
      const user = userEvent.setup();
      withTiles();
      setQueue([STUDY]);
      renderTab('compose', false);

      await user.type(await screen.findByLabelText('Your answer'), '我学习中文');
      await user.click(screen.getByRole('button', { name: 'Check' }));

      await screen.findByText('Right');
      const saved = vi.mocked(saveGrade).mock.calls[0][1];
      expect(saved).toMatchObject({
        attempts: [expect.objectContaining({ answer: '我学习中文' })],
      });
      expect(saved).not.toHaveProperty('tiles');
      expect(saved).not.toHaveProperty('input');
    });
  });

  it('uses only words at bank 3 or more', async () => {
    setQueue([word(1, '学习', 2)]);
    renderTab('compose');

    expect(await screen.findByText('Nothing to practise')).toBeInTheDocument();
  });
});

describe('a queue load that does not settle (#664)', () => {
  it.each(['comprehend', 'compose'] as const)(
    'the %s tab shows "Still loading…" at 8 seconds and the error with Try again at 20',
    async (tab) => {
      vi.useFakeTimers();
      try {
        vi.mocked(loadQueueData).mockClear();
        vi.mocked(loadQueueData).mockReturnValueOnce(new Promise(() => {}));
        setQueue([]);
        renderTab(tab, false);

        await act(() => vi.advanceTimersByTimeAsync(LOAD_SLOW_MS));
        expect(screen.getByText('Still loading…')).toBeInTheDocument();

        await act(() => vi.advanceTimersByTimeAsync(LOAD_TIMEOUT_MS - LOAD_SLOW_MS));
        expect(screen.getByRole('alert')).toHaveTextContent(copy.sentenceTabs.loadFailed);
        // The Retry must not wait on the fetch that stalled.
        expect(forgetPendingSentenceFiles).toHaveBeenCalled();

        await act(async () => screen.getByRole('button', { name: copy.sentence.tryAgain }).click());
        await act(() => vi.advanceTimersByTimeAsync(0));
        expect(loadQueueData).toHaveBeenCalledTimes(2);
        expect(screen.getByText(copy.sentenceTabs.nothing)).toBeInTheDocument();
      } finally {
        vi.useRealTimers();
      }
    },
  );
});
