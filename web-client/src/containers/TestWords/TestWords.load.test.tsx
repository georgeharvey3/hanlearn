/**
 * The Test page when the words load slowly, or never (#664). The real
 * `initWords` runs against a word service whose read never settles.
 */
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';

vi.mock('../../firebase/config', () => ({ auth: {}, db: {}, functions: {}, analytics: null }));
vi.mock('../../utils/devTestMode', () => ({ getDevTestConfig: vi.fn().mockReturnValue(null) }));
vi.mock('../../services/wordService', () => ({
  getUserWordLists: vi.fn(),
  getUserWords: vi.fn(),
  getListStats: vi.fn(),
}));
vi.mock('../../services/errorReporting', () => ({ reportError: vi.fn(() => 'event-id') }));
vi.mock('../../components/Test/Test', () => ({
  default: () => <div data-testid="mock-test">Test</div>,
}));
vi.mock('../../components/Test/NewWords/NewWords', () => ({
  default: () => <div data-testid="mock-new-words">NewWords</div>,
}));

import React from 'react';
import { act, screen } from '@testing-library/react';

import TestWords from './TestWords';
import { renderWithProviders, authenticatedState, createTestStore } from '../../test/utils';
import * as wordService from '../../services/wordService';
import { LOAD_SLOW_MS, LOAD_TIMEOUT_MS } from '../../services/loadTracker';
import { Word } from '../../types/models';

const service = vi.mocked(wordService);
const never = <T,>() => new Promise<T>(() => {});

const dueWord: Word = {
  id: 1,
  simp: '你好',
  trad: '你好',
  pinyin: 'ni3 hao3',
  meaning: 'hello',
  level: 2,
  due_date: new Date(Date.now() - 1000).toISOString(),
};

function renderPage() {
  const store = createTestStore({
    ...authenticatedState(),
    addWords: {
      lists: [{ id: 'default', name: 'General', createdAt: '', order: 0 }],
      activeListId: 'default',
      words: [],
      listStats: {},
      loading: false,
      error: false,
    },
  });
  renderWithProviders(<TestWords />, { store });
}

const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe('TestWords — a load that does not settle', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    localStorage.clear();
    service.getUserWordLists.mockResolvedValue([
      { id: 'default', name: 'General', createdAt: '', order: 0 },
    ]);
    service.getListStats.mockResolvedValue({});
    service.getUserWords.mockReturnValue(never());
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows "Still loading…" at 8 seconds', async () => {
    renderPage();
    await advance(LOAD_SLOW_MS - 100);
    expect(screen.queryByText('Still loading…')).not.toBeInTheDocument();
    await advance(100);
    expect(screen.getByText('Still loading…')).toBeInTheDocument();
  });

  it('shows the error in the session frame at 20 seconds, never "nothing due"', async () => {
    renderPage();
    await advance(LOAD_TIMEOUT_MS);

    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't load your words.");
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'End session' })).toBeInTheDocument();
    expect(screen.queryByText(/nothing due/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/no words yet/i)).not.toBeInTheDocument();
  });

  it('shows the error, not "nothing due", when the load fails', async () => {
    service.getUserWordLists.mockRejectedValue(new Error('unavailable'));
    renderPage();
    await advance(0);

    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't load your words.");
    expect(screen.queryByText(/nothing due/i)).not.toBeInTheDocument();
  });

  it('loads the words again from the start on Retry, and starts the session', async () => {
    renderPage();
    await advance(LOAD_TIMEOUT_MS);
    // A stalled step resets the connection and loads again by itself (#670),
    // so the lists have been asked for more than once by now.
    const before = service.getUserWordLists.mock.calls.length;

    service.getUserWords.mockResolvedValue([dueWord]);
    await act(async () => {
      screen.getByRole('button', { name: 'Retry' }).click();
    });
    await advance(0);

    expect(service.getUserWordLists).toHaveBeenCalledTimes(before + 1);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByTestId('mock-test')).toBeInTheDocument();
  });
});
