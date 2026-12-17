/**
 * The tone picker (#630). Speech fills the syllables of a pinyin answer, and
 * the learner taps each tone: the recognizer hears characters, not tones.
 *
 * Each test renders the Test screen with a fake recognizer, acts as the
 * learner does, and checks the screen and the results the session sends.
 */
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';

vi.mock('../../firebase/config', () => ({ auth: {}, db: {}, functions: {} }));
vi.mock('./constants', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./constants')>()),
  beep: { play: vi.fn() },
  fail: { play: vi.fn() },
}));
vi.mock('howler', () => ({
  Howl: class {
    play = vi.fn();
    stop = vi.fn();
  },
}));
vi.mock('../../services/dictionaryService', () => ({
  fetchAlternatives: vi.fn().mockResolvedValue({}),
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

import React from 'react';
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import Test from './Test';
import { renderWithProviders, authenticatedState, createTestStore } from '../../test/utils';
import { Direction, Word, WordDirectionResults } from '../../types/models';
import { SessionPlan } from './Logic/TestLogic';

const dongxi: Word = {
  id: 7,
  simp: '东西',
  trad: '東西',
  pinyin: 'dong1 xi5',
  meaning: 'thing',
  level: 1,
  due_date: '2020/01/01',
};

const planOf = (direction: Direction): SessionPlan => ({
  words: [dongxi],
  queue: [{ index: '0', aCategory: direction[0] as 'P', qCategory: direction[1] as 'C' }],
  newWords: [],
});

let listeners: Record<string, (event: unknown) => void> = {};

/** The recognizer hears `transcript`, as the Web Speech API reports it. */
const hear = (transcript: string) =>
  act(() => {
    listeners.audiostart?.({});
    listeners.result?.({ results: [Object.assign([{ transcript }], { isFinal: true })] });
    listeners.end?.({});
  });

beforeEach(() => {
  listeners = {};
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation((key: string) =>
    ['useHandwriting', 'useSoundEffects', 'useFlashcards'].includes(key) ? 'false' : null,
  );
  class FakeRecognition {
    lang = '';
    start = vi.fn();
    abort = vi.fn();
    stop = vi.fn();
    addEventListener = (event: string, handler: (e: unknown) => void) => {
      listeners[event] = handler;
    };
    removeEventListener = vi.fn();
  }
  (window as any).webkitSpeechRecognition = FakeRecognition;
  sent.mockClear();
});

afterEach(() => {
  vi.restoreAllMocks();
  (window as any).webkitSpeechRecognition = undefined;
});

/** The save of the session, which the parent of Test owns (#670). */
const sent = vi.fn();

function renderQuestion(direction: Direction = 'PC') {
  const store = createTestStore({
    ...authenticatedState(),
    settings: { speechAvailable: true, synthAvailable: false },
  });
  const user = userEvent.setup();
  renderWithProviders(<Test words={[dongxi]} plan={planOf(direction)} onFinishTest={sent} />, {
    store,
  });
  return { user };
}

async function speak(user: ReturnType<typeof userEvent.setup>, transcript: string) {
  await user.click(screen.getByRole('button', { name: 'Record speech' }));
  hear(transcript);
}

const syllable = (name: string) => screen.getByRole('group', { name });
const tap = (user: ReturnType<typeof userEvent.setup>, name: string, tone: string) =>
  user.click(within(syllable(name)).getByRole('button', { name: tone }));

/** The reveal of a lapse waits for Continue; the last pass ends the session at once. */
async function finish(user: ReturnType<typeof userEvent.setup>) {
  const next = screen.queryByRole('button', { name: 'Continue' });
  if (next) await user.click(next);
}

/** The detail the session sent for its one question. */
function sentDetail(): WordDirectionResults {
  const calls = sent.mock.calls;
  expect(calls).toHaveLength(1);
  return (calls[0][0] as WordDirectionResults[])[0];
}

describe('Tone picker', () => {
  it('shows the heard syllables without tones, and sends nothing', async () => {
    const { user } = renderQuestion();
    await speak(user, '东西');

    expect(syllable('dong')).toBeInTheDocument();
    expect(syllable('xi')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Your answer' })).not.toBeInTheDocument();
    expect(screen.queryByText('dong1', { exact: false })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Check' })).toBeDisabled();
    expect(sent).not.toHaveBeenCalled();
  });

  it('keeps Check disabled until each syllable has a tone, the neutral tone included', async () => {
    const { user } = renderQuestion();
    await speak(user, '东西');

    await tap(user, 'dong', 'Tone 1');
    expect(screen.getByRole('button', { name: 'Check' })).toBeDisabled();
    await tap(user, 'xi', 'Neutral tone');
    expect(screen.getByRole('button', { name: 'Check' })).toBeEnabled();
  });

  it('passes correct taps, and logs the answer as spoken', async () => {
    const { user } = renderQuestion();
    await speak(user, '东西');
    await tap(user, 'dong', 'Tone 1');
    await tap(user, 'xi', 'Neutral tone');
    await user.click(screen.getByRole('button', { name: 'Check' }));

    await finish(user);
    expect(sentDetail()).toMatchObject({
      directions: { PC: 'pass' },
      details: { PC: { spoken: true } },
    });
  });

  it('lets the learner change a tap before sending', async () => {
    const { user } = renderQuestion();
    await speak(user, '东西');
    await tap(user, 'dong', 'Tone 4');
    await tap(user, 'dong', 'Tone 1');
    await tap(user, 'xi', 'Neutral tone');
    await user.click(screen.getByRole('button', { name: 'Check' }));
    await finish(user);

    expect(sentDetail()).toMatchObject({ directions: { PC: 'pass' } });
  });

  it('corrects a misheard syllable in place, keeps its tap, and passes', async () => {
    const { user } = renderQuestion();
    await speak(user, '冬天');
    await tap(user, 'tian', 'Neutral tone');
    await user.click(screen.getByRole('button', { name: 'Correct the syllable tian' }));
    const field = screen.getByRole('textbox', { name: 'Correct the syllable tian' });
    await user.clear(field);
    await user.type(field, 'xi{Enter}');

    expect(syllable('xi')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Your answer' })).not.toBeInTheDocument();
    await tap(user, 'dong', 'Tone 1');
    await user.click(screen.getByRole('button', { name: 'Check' }));
    await finish(user);

    expect(sentDetail()).toMatchObject({
      directions: { PC: 'pass' },
      details: { PC: { spoken: true } },
    });
  });

  it('adds a syllable that the recognizer missed, split on a space', async () => {
    const { user } = renderQuestion();
    await speak(user, '东');
    await user.click(screen.getByRole('button', { name: 'Correct the syllable dong' }));
    await user.type(
      screen.getByRole('textbox', { name: 'Correct the syllable dong' }),
      ' xi{Enter}',
    );

    expect(syllable('dong')).toBeInTheDocument();
    expect(syllable('xi')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Check' })).toBeDisabled();
  });

  it('marks an incorrect tone, keeps the taps, and grades the retry as a typed retry', async () => {
    const { user } = renderQuestion();
    await speak(user, '东西');
    await tap(user, 'dong', 'Tone 1');
    await tap(user, 'xi', 'Tone 1');
    await user.click(screen.getByRole('button', { name: 'Check' }));

    expect(screen.getByText('Incorrect tones')).toBeInTheDocument();
    expect(within(syllable('dong')).getByRole('button', { name: 'Tone 1' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(syllable('xi')).toHaveAccessibleDescription('Incorrect tone');
    expect(syllable('dong')).not.toHaveAccessibleDescription('Incorrect tone');

    await tap(user, 'xi', 'Neutral tone');
    await user.click(screen.getByRole('button', { name: 'Check' }));
    await finish(user);
    expect(sentDetail()).toMatchObject({
      directions: { PC: 'lapse' },
      toneErrors: { PC: 1 },
      details: { PC: { spoken: true, misses: 1 } },
    });
  });

  it('replaces the syllables and clears the taps on a new transcript', async () => {
    const { user } = renderQuestion();
    await speak(user, '东西');
    await tap(user, 'dong', 'Tone 1');
    await speak(user, '冬季');

    expect(syllable('ji')).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'xi' })).not.toBeInTheDocument();
    expect(within(syllable('dong')).getByRole('button', { name: 'Tone 1' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('keeps the tapped tones as numbers on the keyboard, and logs the answer as spoken', async () => {
    const { user } = renderQuestion();
    await speak(user, '东西');
    await tap(user, 'dong', 'Tone 1');
    await user.click(screen.getByRole('button', { name: 'Use keyboard' }));

    const input = screen.getByRole('textbox', { name: 'Your answer' });
    expect(input).toHaveValue('dong1 xi');
    await user.type(input, '5');
    await user.click(screen.getByRole('button', { name: 'Check' }));
    await finish(user);
    expect(sentDetail()).toMatchObject({
      directions: { PC: 'pass' },
      details: { PC: { spoken: true } },
    });
  });

  it('opens the text input from the keyboard control after "Incorrect tones"', async () => {
    const { user } = renderQuestion();
    await speak(user, '东西');
    await tap(user, 'dong', 'Tone 1');
    await tap(user, 'xi', 'Tone 1');
    await user.click(screen.getByRole('button', { name: 'Check' }));
    await user.click(screen.getByRole('button', { name: 'Use keyboard' }));

    const input = screen.getByRole('textbox', { name: 'Your answer' });
    expect(input).toHaveValue('dong1 xi1');
    expect(input).toHaveFocus();
  });

  it('logs a typed pinyin answer as not spoken', async () => {
    const { user } = renderQuestion();
    await user.type(screen.getByRole('textbox', { name: 'Your answer' }), 'dong1 xi5');
    await user.click(screen.getByRole('button', { name: 'Check' }));
    await finish(user);
    expect(sentDetail()).toMatchObject({
      directions: { PC: 'pass' },
      details: { PC: { spoken: false } },
    });
  });

  it('still puts a transcript on a meaning question in the text input', async () => {
    const { user } = renderQuestion('MC');
    await speak(user, 'thing');

    expect(screen.getByRole('textbox', { name: 'Your answer' })).toHaveValue('thing');
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
    expect(sent).not.toHaveBeenCalled();
  });
});
