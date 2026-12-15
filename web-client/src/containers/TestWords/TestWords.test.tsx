/**
 * Tests for TestWords container — the top-level test session orchestrator.
 *
 * Focus areas:
 * - Auth guard (redirect when unauthenticated)
 * - "Nothing due" screen with Add words / Practise buttons
 * - Demo mode bypass (no auth required, fixed demo words)
 * - initWords called on mount for authenticated users
 * - Practice mode starts when Practise is clicked
 * - "Practise missed words" on the summary practises those words only, in their missed directions
 */
import { vi, describe, it, expect, beforeEach } from 'vitest';

vi.mock('../../firebase/config', () => ({ auth: {}, db: {}, functions: {} }));
vi.mock('../../utils/devTestMode', () => ({ getDevTestConfig: vi.fn().mockReturnValue(null) }));
vi.mock('../../store/actions/index', () => ({
  initWords: vi.fn(() => ({ type: 'INIT_WORDS_NOOP' })),
  finishTest: vi.fn(() => ({ type: 'FINISH_TEST_NOOP' })),
  postWord: vi.fn(() => ({ type: 'POST_WORD_NOOP' })),
  switchActiveList: vi.fn(() => ({ type: 'SWITCH_LIST_NOOP' })),
}));

vi.mock('../../services/wordService', () => ({
  getUserWords: vi.fn().mockResolvedValue([]),
}));

// Howler is used by child components — mock it globally
vi.mock('howler', () => ({
  Howl: vi.fn().mockImplementation(() => ({ play: vi.fn(), stop: vi.fn() })),
}));

// Module-level refs for capturing props from mocked child components
let capturedTestProps: Record<string, unknown> = {};
let capturedSummaryProps: Record<string, unknown> = {};

// Heavy child components that require their own service deps — mock them out
vi.mock('../../components/Test/Test', () => ({
  default: (props: Record<string, unknown>) => {
    capturedTestProps = props;
    const words = (props.words as { simp: string }[]) ?? [];
    return <div data-testid="mock-test">Test: {words.map((w) => w.simp).join(',')}</div>;
  },
}));
vi.mock('../../components/Test/NewWords/NewWords', () => ({
  default: ({ words }: { words: { simp: string }[] }) => {
    return <div data-testid="mock-new-words">NewWords: {words.map((w) => w.simp).join(',')}</div>;
  },
}));
vi.mock('../../services/sentenceTabsService', () => ({
  loadTabStatuses: vi.fn().mockResolvedValue({
    comprehend: { ready: true, count: 1 },
    compose: { ready: false, count: 0 },
  }),
}));
vi.mock('../../components/Test/TestSummary/TestSummary', () => ({
  default: (props: Record<string, unknown>) => {
    capturedSummaryProps = props;
    return <div data-testid="mock-test-summary">TestSummary</div>;
  },
}));

import React from 'react';
import { screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import TestWords from './TestWords';
import { clearSavedSession } from '../../utils/savedSession';
import { renderWithProviders, authenticatedState, createTestStore } from '../../test/utils';
import * as wordActions from '../../store/actions/index';
import * as wordService from '../../services/wordService';
import { LOAD_TIMEOUT_MS } from '../../services/loadTracker';

const mockedInitWords = vi.mocked(wordActions.initWords);

/** Walk the session to the summary: the test, then its scores. */
async function reachSummary(scores: unknown[]): Promise<void> {
  await waitFor(() => expect(screen.getByTestId('mock-test')).toBeInTheDocument());
  act(() => (capturedTestProps.onVocabComplete as (scores: unknown[]) => void)(scores));
  await waitFor(() => expect(screen.getByTestId('mock-test-summary')).toBeInTheDocument());
}

// Clear all mock state before every test to avoid cross-test contamination
beforeEach(() => {
  vi.clearAllMocks();
  capturedTestProps = {};
  capturedSummaryProps = {};
  mockedInitWords.mockReturnValue(() => {});
  // Each test starts a session, and a session that does not finish is saved so
  // that it can be resumed. Without this, every test after the first would be
  // offered the one before it rather than starting clean. See issue #305.
  clearSavedSession();
  localStorage.removeItem('useHandwriting');
});

/** A word that is due today */
function dueWord(id: number, simp: string, level = 1): import('../../types/models').Word {
  return {
    id,
    simp,
    trad: simp,
    pinyin: 'test',
    meaning: 'test meaning',
    level,
    due_date: new Date(Date.now() - 1000).toISOString(),
  };
}

/** A word not yet due */
function futureWord(id: number, simp: string, level = 2): import('../../types/models').Word {
  return {
    id,
    simp,
    trad: simp,
    pinyin: 'test',
    meaning: 'test meaning',
    level,
    due_date: new Date(Date.now() + 86400000 * 30).toISOString(),
  };
}

describe('TestWords — auth guard', () => {
  it('redirects to / when user is not authenticated', () => {
    const store = createTestStore({
      auth: { userId: null, loading: false, initialized: true, modalOpen: false },
      addWords: {
        lists: [{ id: 'default', name: 'General', createdAt: '', order: 0 }],
        activeListId: 'default',
        words: [],
        listStats: {},
        loading: false,
        error: false,
      },
      settings: { speechAvailable: false, synthAvailable: false },
    });
    renderWithProviders(<TestWords />, { store });
    // BrowserRouter rewrites to /, so the TestWords content should not be visible
    expect(screen.queryByText(/nothing due/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /add words/i })).not.toBeInTheDocument();
  });
});

describe('TestWords — empty list / no words due', () => {
  it('shows "No words yet" when the word list is empty', async () => {
    const store = createTestStore({
      ...authenticatedState(),
      addWords: {
        lists: [{ id: 'default', name: 'General', createdAt: '', order: 0 }],
        activeListId: 'default',
        words: [],
        listStats: {},
        loading: true,
        error: false,
      },
    });
    renderWithProviders(<TestWords />, { store });
    await act(async () => {
      store.dispatch({ type: 'SET_WORDS', words: [] });
    });
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'No words yet' })).toBeInTheDocument();
    });
  });

  it('shows Add words when no words are due', async () => {
    const store = createTestStore({
      ...authenticatedState(),
      addWords: {
        lists: [{ id: 'default', name: 'General', createdAt: '', order: 0 }],
        activeListId: 'default',
        words: [],
        listStats: {},
        loading: true,
        error: false,
      },
    });
    renderWithProviders(<TestWords />, { store });
    await act(async () => {
      store.dispatch({ type: 'SET_WORDS', words: [] });
    });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /add words/i })).toBeInTheDocument();
    });
  });

  it('does NOT show Practise when the list is empty', async () => {
    const store = createTestStore({
      ...authenticatedState(),
      addWords: {
        lists: [{ id: 'default', name: 'General', createdAt: '', order: 0 }],
        activeListId: 'default',
        words: [],
        listStats: {},
        loading: true,
        error: false,
      },
    });
    renderWithProviders(<TestWords />, { store });
    await act(async () => {
      store.dispatch({ type: 'SET_WORDS', words: [] });
    });
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'No words yet' })).toBeInTheDocument();
    });
    expect(screen.queryByRole('button', { name: 'Practise' })).not.toBeInTheDocument();
  });

  it('shows Practise when there are words in list but none due', async () => {
    const store = createTestStore({
      ...authenticatedState(),
      addWords: {
        lists: [{ id: 'default', name: 'General', createdAt: '', order: 0 }],
        activeListId: 'default',
        words: [futureWord(1, '你好')],
        listStats: {},
        loading: false,
        error: false,
      },
    });
    renderWithProviders(<TestWords />, { store });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Practise' })).toBeInTheDocument();
    });
  });
});

describe('TestWords — initWords side-effect', () => {
  it('calls initWords on mount when authenticated', async () => {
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
    await waitFor(() => {
      expect(mockedInitWords).toHaveBeenCalledTimes(1);
    });
  });

  it('does NOT call initWords in demo mode', async () => {
    renderWithProviders(<TestWords isDemo />, { store: createTestStore() });
    // Small async settle — no calls should happen
    await new Promise((r) => setTimeout(r, 50));
    expect(mockedInitWords).not.toHaveBeenCalled();
  });
});

describe('TestWords — demo mode', () => {
  it('renders demo word without requiring authentication', async () => {
    // No userId in store — demo should bypass auth
    const store = createTestStore({
      auth: { userId: null, loading: false, initialized: true, modalOpen: false },
      addWords: {
        lists: [{ id: 'default', name: 'General', createdAt: '', order: 0 }],
        activeListId: 'default',
        words: [],
        listStats: {},
        loading: false,
        error: false,
      },
      settings: { speechAvailable: false, synthAvailable: false },
    });
    renderWithProviders(<TestWords isDemo />, { store });
    // In demo mode the NewWords stage is shown with the demo word 你好
    await waitFor(() => {
      expect(screen.getByTestId('mock-new-words')).toBeInTheDocument();
    });
  });
});

describe('TestWords — active session with due words', () => {
  it('shows the Test component (vocab stage) when there are due words with level > 1', async () => {
    // Words with level > 1 skip the 'new' stage and go directly to 'vocab'
    const store = createTestStore({
      ...authenticatedState(),
      addWords: {
        lists: [{ id: 'default', name: 'General', createdAt: '', order: 0 }],
        activeListId: 'default',
        words: [dueWord(1, '你好', 2)],
        listStats: {},
        loading: false,
        error: false,
      },
    });
    renderWithProviders(<TestWords />, { store });
    await waitFor(() => {
      expect(screen.getByTestId('mock-test')).toBeInTheDocument();
    });
  });

  it('shows NewWords stage when there are level-1 words due', async () => {
    const store = createTestStore({
      ...authenticatedState(),
      addWords: {
        lists: [{ id: 'default', name: 'General', createdAt: '', order: 0 }],
        activeListId: 'default',
        words: [dueWord(1, '你好', 1)],
        listStats: {},
        loading: false,
        error: false,
      },
    });
    renderWithProviders(<TestWords />, { store });
    await waitFor(() => {
      expect(screen.getByTestId('mock-new-words')).toBeInTheDocument();
    });
  });

  it('hides the stepper while the Test stage fills the screen', async () => {
    const store = createTestStore({
      ...authenticatedState(),
      addWords: {
        lists: [{ id: 'default', name: 'General', createdAt: '', order: 0 }],
        activeListId: 'default',
        words: [dueWord(1, '你好', 2)],
        listStats: {},
        loading: false,
        error: false,
      },
    });
    renderWithProviders(<TestWords />, { store });
    await waitFor(() => {
      expect(screen.getByTestId('mock-test')).toBeInTheDocument();
    });
    expect(screen.queryByText('Done')).not.toBeInTheDocument();
  });
});

describe('TestWords — the collection for alternative answers', () => {
  const storeFor = (activeListId: string, words: import('../../types/models').Word[]) =>
    createTestStore({
      ...authenticatedState(),
      addWords: {
        lists: [{ id: 'default', name: 'General', createdAt: '', order: 0 }],
        activeListId,
        words,
        listStats: {},
        loading: false,
        error: false,
      },
    });

  it('hands the session every word of the learner, not only the list', async () => {
    const listWord = dueWord(1, '你好', 2);
    const otherWord = futureWord(2, '再见');
    vi.mocked(wordService.getUserWords).mockResolvedValue([listWord, otherWord]);

    renderWithProviders(<TestWords />, { store: storeFor('default', [listWord]) });

    await waitFor(() => expect(capturedTestProps.collection).toEqual([listWord, otherWord]));
    expect(wordService.getUserWords).toHaveBeenCalledWith('test-user-123');
  });

  it('hands the list until the collection arrives, and if it never does', async () => {
    const listWord = dueWord(1, '你好', 2);
    vi.mocked(wordService.getUserWords).mockRejectedValue(new Error('offline'));

    renderWithProviders(<TestWords />, { store: storeFor('default', [listWord]) });

    await waitFor(() => expect(screen.getByTestId('mock-test')).toBeInTheDocument());
    expect(capturedTestProps.collection).toEqual([listWord]);
  });

  it('hands the list when the read of the collection times out', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const listWord = dueWord(1, '你好', 2);
      vi.mocked(wordService.getUserWords).mockReturnValue(new Promise(() => {}));

      renderWithProviders(<TestWords />, { store: storeFor('default', [listWord]) });
      await act(() => vi.advanceTimersByTimeAsync(LOAD_TIMEOUT_MS));

      expect(screen.getByTestId('mock-test')).toBeInTheDocument();
      expect(capturedTestProps.collection).toEqual([listWord]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('reads nothing more when the session already covers all lists', async () => {
    const word = dueWord(1, '你好', 2);

    renderWithProviders(<TestWords />, { store: storeFor('__all__', [word]) });

    await waitFor(() => expect(capturedTestProps.collection).toEqual([word]));
    expect(wordService.getUserWords).not.toHaveBeenCalled();
  });
});

describe('TestWords — practice mode', () => {
  it('starts practice mode (Test stage) when Practise is clicked', async () => {
    const user = userEvent.setup();
    const store = createTestStore({
      ...authenticatedState(),
      addWords: {
        lists: [{ id: 'default', name: 'General', createdAt: '', order: 0 }],
        activeListId: 'default',
        words: [futureWord(1, '你好')],
        listStats: {},
        loading: false,
        error: false,
      },
    });
    renderWithProviders(<TestWords />, { store });

    const practiceBtn = await screen.findByRole('button', { name: 'Practise' });
    await user.click(practiceBtn);

    await waitFor(() => {
      expect(screen.getByTestId('mock-test')).toBeInTheDocument();
    });
  });
});

describe('TestWords — summary', () => {
  it('hands the summary the scores, the words and the practice flag', async () => {
    const store = createTestStore({
      ...authenticatedState(),
      addWords: {
        lists: [{ id: 'default', name: 'General', createdAt: '', order: 0 }],
        activeListId: 'default',
        words: [dueWord(1, '你好', 2)],
        listStats: {},
        loading: false,
        error: false,
      },
    });
    renderWithProviders(<TestWords />, { store });
    const scores = [{ char: '你好', direction: 'MC', result: 'fail' }];
    await reachSummary(scores);
    expect(capturedSummaryProps.scores).toEqual(scores);
    expect((capturedSummaryProps.words as { simp: string }[]).map((w) => w.simp)).toEqual(['你好']);
    expect(capturedSummaryProps.practiceMode).toBe(false);
  });

  it('hands the summary the sentence tabs, and opens the tab it asks for', async () => {
    const store = createTestStore({
      ...authenticatedState(),
      addWords: {
        lists: [{ id: 'default', name: 'General', createdAt: '', order: 0 }],
        activeListId: 'default',
        words: [dueWord(1, '你好', 2)],
        listStats: {},
        loading: false,
        error: false,
      },
    });
    renderWithProviders(<TestWords />, { store });
    await reachSummary([{ char: '你好', direction: 'MC', result: 'pass' }]);

    await waitFor(() => {
      expect(capturedSummaryProps.sentenceTabs).toEqual({
        comprehend: { ready: true, count: 1 },
        compose: { ready: false, count: 0 },
      });
    });
    act(() => {
      (capturedSummaryProps.onSentenceTab as (tab: string) => void)('comprehend');
    });
    expect(window.location.pathname).toBe('/comprehend');
  });

  it('"Practise missed words" asks those words only, in their missed directions', async () => {
    const words = [dueWord(1, '你好', 2), dueWord(2, '学生', 2)];
    const store = createTestStore({
      ...authenticatedState(),
      addWords: {
        lists: [{ id: 'default', name: 'General', createdAt: '', order: 0 }],
        activeListId: 'default',
        words,
        listStats: {},
        loading: false,
        error: false,
      },
    });
    renderWithProviders(<TestWords />, { store });
    await reachSummary([
      { char: '你好', direction: 'MC', result: 'pass' },
      { char: '学生', direction: 'MC', result: 'fail' },
    ]);

    // Handwriting is off now, but the learner missed 学生 in CM a moment ago.
    localStorage.setItem('useHandwriting', 'false');
    act(() =>
      (capturedSummaryProps.onPracticeMissed as (m: unknown[]) => void)([
        { word: words[1], direction: 'CM' },
      ]),
    );

    await waitFor(() => {
      expect(screen.getByTestId('mock-test')).toHaveTextContent('Test: 学生');
    });
    expect(capturedTestProps.practiceMode).toBe(true);
    expect(capturedTestProps.plan).toMatchObject({
      queue: [{ index: '0', aCategory: 'C', qCategory: 'M' }],
      newWords: [],
    });
    expect(screen.queryByTestId('mock-new-words')).not.toBeInTheDocument();
  });
});

describe('TestWords — word page from the summary', () => {
  const summaryStore = () =>
    createTestStore({
      ...authenticatedState(),
      addWords: {
        lists: [{ id: 'default', name: 'General', createdAt: '', order: 0 }],
        activeListId: 'default',
        words: [dueWord(1, '你好', 2)],
        listStats: {},
        loading: false,
        error: false,
      },
    });

  it('opens the word page uncovered, and Back shows the same summary again', async () => {
    window.history.pushState({ key: 'start', state: undefined }, '', '/test-words');
    const { unmount } = renderWithProviders(<TestWords />, { store: summaryStore() });
    const scores = [{ char: '你好', direction: 'MC', result: 'fail' }];
    await reachSummary(scores);

    act(() => (capturedSummaryProps.onOpenWord as (id: number) => void)(1));
    expect(window.location.pathname).toBe('/word/1');
    expect(window.history.state.state).toEqual({ shown: true });
    unmount();

    // Back from the word page: the entry the summary marked before it left.
    window.history.back();
    await waitFor(() => expect(window.location.pathname).toBe('/test-words'));
    expect(window.history.state.state).toEqual({ summary: true });

    capturedSummaryProps = {};
    capturedTestProps = {};
    renderWithProviders(<TestWords />, { store: summaryStore() });
    await waitFor(() => expect(screen.getByTestId('mock-test-summary')).toBeInTheDocument());
    expect(screen.queryByTestId('mock-test')).not.toBeInTheDocument();
    expect(capturedSummaryProps.scores).toEqual(scores);
    expect((capturedSummaryProps.words as { simp: string }[]).map((w) => w.simp)).toEqual(['你好']);
  });

  it('starts a new session when the entry is not marked', async () => {
    window.history.pushState({ key: 'fresh', state: undefined }, '', '/test-words');
    renderWithProviders(<TestWords />, { store: summaryStore() });
    await waitFor(() => expect(screen.getByTestId('mock-test')).toBeInTheDocument());
    expect(screen.queryByTestId('mock-test-summary')).not.toBeInTheDocument();
  });
});

describe('TestWords — cross-list (Test All) mode', () => {
  it('names "All lists" when __all__ is active and no words are due', async () => {
    const store = createTestStore({
      ...authenticatedState(),
      addWords: {
        lists: [
          { id: 'default', name: 'General', createdAt: '', order: 0 },
          { id: 'list-1', name: 'HSK 1', createdAt: '', order: 1 },
        ],
        activeListId: '__all__',
        words: [],
        listStats: {},
        loading: true,
        error: false,
      },
    });
    renderWithProviders(<TestWords />, { store });
    await act(async () => {
      store.dispatch({ type: 'SET_WORDS', words: [futureWord(1, '你好')] });
    });
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Nothing due in All lists' })).toBeInTheDocument();
    });
  });

  it('shows "Test all lists" when viewing one list with due words in other lists', async () => {
    const store = createTestStore({
      ...authenticatedState(),
      addWords: {
        lists: [
          { id: 'default', name: 'General', createdAt: '', order: 0 },
          { id: 'list-1', name: 'HSK 1', createdAt: '', order: 1 },
        ],
        activeListId: 'default',
        words: [],
        listStats: {
          default: { due: 0, total: 3 },
          'list-1': { due: 2, total: 5 },
          __all__: { due: 2, total: 8 },
        },
        loading: true,
        error: false,
      },
    });
    renderWithProviders(<TestWords />, { store });
    await act(async () => {
      store.dispatch({ type: 'SET_WORDS', words: [] });
    });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Test all lists · 2' })).toBeInTheDocument();
    });
  });
});

describe('TestWords — stage transitions', () => {
  /**
   * These tests use the capturedTestProps ref populated by the mocked Test component.
   * The mocked Test component stores every prop it receives into capturedTestProps on render,
   * so we can call onVocabComplete from the test body.
   */

  it('shows summary stage when onVocabComplete is called from Test component', async () => {
    const store = createTestStore({
      ...authenticatedState(),
      addWords: {
        lists: [{ id: 'default', name: 'General', createdAt: '', order: 0 }],
        activeListId: 'default',
        words: [dueWord(1, '你好', 2)],
        listStats: {},
        loading: false,
        error: false,
      },
    });
    renderWithProviders(<TestWords />, { store });

    await waitFor(() => {
      expect(screen.getByTestId('mock-test')).toBeInTheDocument();
      expect(typeof capturedTestProps.onVocabComplete).toBe('function');
    });

    (
      capturedTestProps.onVocabComplete as (
        scores: import('../../types/models').WordScore[],
      ) => void
    )([{ char: '你好', direction: 'MC', result: 'pass' }]);

    await waitFor(() => {
      expect(screen.getByTestId('mock-test-summary')).toBeInTheDocument();
    });
  });
});

describe('TestWords — the save of a finished session (#670)', () => {
  const finishedStore = () =>
    createTestStore({
      ...authenticatedState(),
      addWords: {
        lists: [{ id: 'default', name: 'General', createdAt: '', order: 0 }],
        activeListId: 'default',
        words: [dueWord(1, '你好', 2)],
        listStats: {},
        loading: false,
        error: false,
      },
    });

  /** End the session: the engine sends the grades, then the scores. */
  async function finishSession(): Promise<void> {
    await waitFor(() => expect(screen.getByTestId('mock-test')).toBeInTheDocument());
    act(() => {
      (capturedTestProps.onFinishTest as (r: unknown[]) => void)([
        { word_id: 1, directions: { MC: 'pass' } },
      ]);
      (capturedTestProps.onVocabComplete as (s: unknown[]) => void)([
        { char: '你好', direction: 'MC', result: 'pass' },
      ]);
    });
  }

  it('shows the summary only once the results are saved', async () => {
    let saved!: () => void;
    vi.mocked(wordActions.finishTest).mockReturnValue(
      (() =>
        new Promise<void>((resolve) => {
          saved = resolve;
        })) as never,
    );
    renderWithProviders(<TestWords />, { store: finishedStore() });

    await finishSession();
    expect(screen.getByText('Saving your results…')).toBeInTheDocument();
    expect(screen.queryByTestId('mock-test-summary')).not.toBeInTheDocument();

    await act(async () => saved());
    await waitFor(() => expect(screen.getByTestId('mock-test-summary')).toBeInTheDocument());
  });

  it('offers Retry and a way out when the save fails, and Retry saves again', async () => {
    vi.mocked(wordActions.finishTest)
      .mockReturnValueOnce((() => Promise.reject(new Error('unavailable'))) as never)
      .mockReturnValueOnce((() => Promise.resolve()) as never);
    const user = userEvent.setup();
    renderWithProviders(<TestWords />, { store: finishedStore() });

    await finishSession();
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
    expect(screen.getByText("Your results haven't saved yet.")).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Leave without saving' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(screen.getByTestId('mock-test-summary')).toBeInTheDocument());
    expect(wordActions.finishTest).toHaveBeenCalledTimes(2);
  });
});

describe('TestWords — other lists with due words', () => {
  it('lists the other lists that have due words', async () => {
    const store = createTestStore({
      ...authenticatedState(),
      addWords: {
        lists: [
          { id: 'default', name: 'General', createdAt: '', order: 0 },
          { id: 'hsk1', name: 'HSK 1', createdAt: '', order: 1 },
          { id: 'hsk2', name: 'HSK 2', createdAt: '', order: 2 },
        ],
        activeListId: 'default',
        words: [],
        listStats: {
          hsk1: { due: 3, total: 10 },
          hsk2: { due: 0, total: 5 },
        },
        loading: true,
        error: false,
      },
    });
    renderWithProviders(<TestWords />, { store });
    await act(async () => {
      store.dispatch({ type: 'SET_WORDS', words: [] });
    });

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'No words yet' })).toBeInTheDocument();
    });

    // HSK 1 has due words; HSK 2 has none
    expect(screen.getByText('Other lists')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'HSK 13 due' })).toBeInTheDocument();
    expect(screen.queryByText(/HSK 2/)).not.toBeInTheDocument();
  });

  it('shows no other lists and no "Test all lists" when nothing is due anywhere', async () => {
    const store = createTestStore({
      ...authenticatedState(),
      addWords: {
        lists: [
          { id: 'default', name: 'General', createdAt: '', order: 0 },
          { id: 'hsk1', name: 'HSK 1', createdAt: '', order: 1 },
        ],
        activeListId: 'default',
        words: [],
        listStats: {
          hsk1: { due: 0, total: 5 },
        },
        loading: true,
        error: false,
      },
    });
    renderWithProviders(<TestWords />, { store });
    await act(async () => {
      store.dispatch({ type: 'SET_WORDS', words: [] });
    });

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'No words yet' })).toBeInTheDocument();
    });
    expect(screen.queryByText('Other lists')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Test all lists/ })).not.toBeInTheDocument();
  });

  it('calls switchActiveList when another list is clicked', async () => {
    const user = userEvent.setup();
    const mockedSwitchList = vi.mocked(wordActions.switchActiveList);
    mockedSwitchList.mockReturnValue({ type: 'SWITCH_LIST_NOOP' } as any);

    const store = createTestStore({
      ...authenticatedState(),
      addWords: {
        lists: [
          { id: 'default', name: 'General', createdAt: '', order: 0 },
          { id: 'hsk1', name: 'HSK 1', createdAt: '', order: 1 },
        ],
        activeListId: 'default',
        words: [],
        listStats: {
          hsk1: { due: 5, total: 10 },
        },
        loading: true,
        error: false,
      },
    });
    renderWithProviders(<TestWords />, { store });
    await act(async () => {
      store.dispatch({ type: 'SET_WORDS', words: [] });
    });

    const chip = await screen.findByRole('button', { name: 'HSK 15 due' });
    await user.click(chip);

    expect(mockedSwitchList).toHaveBeenCalledWith('hsk1');
  });
});

describe('TestWords — loading state', () => {
  it('shows the loading screen when words are loading and no words selected yet', async () => {
    const store = createTestStore({
      ...authenticatedState(),
      addWords: {
        lists: [{ id: 'default', name: 'General', createdAt: '', order: 0 }],
        activeListId: 'default',
        words: [],
        listStats: {},
        loading: true,
        error: false,
      },
    });
    renderWithProviders(<TestWords />, { store });

    await waitFor(() => {
      expect(screen.getByRole('progressbar', { name: 'Loading' })).toBeInTheDocument();
    });
  });

  it('does not flash "Nothing due" while words are being initialised', async () => {
    // Simulate words already loaded but not yet processed into selectedWords.
    // Before the fix this would briefly show the "Nothing due" screen.
    const store = createTestStore({
      ...authenticatedState(),
      addWords: {
        lists: [{ id: 'default', name: 'General', createdAt: '', order: 0 }],
        activeListId: 'default',
        words: [dueWord(1, '你好', 2)],
        listStats: {},
        loading: false,
        error: false,
      },
    });
    renderWithProviders(<TestWords />, { store });

    // The test component should appear (after initialization), never the "nothing due" text
    await waitFor(() => {
      expect(screen.getByTestId('mock-test')).toBeInTheDocument();
    });
    // Verify "Nothing due" was never shown
    expect(screen.queryByText(/nothing due/i)).not.toBeInTheDocument();
  });
});

describe('TestWords — Test all lists', () => {
  it('calls switchActiveList with __all__ when "Test all lists" is clicked', async () => {
    const user = userEvent.setup();
    const mockedSwitchList = vi.mocked(wordActions.switchActiveList);
    mockedSwitchList.mockReturnValue({ type: 'SWITCH_LIST_NOOP' } as any);

    const store = createTestStore({
      ...authenticatedState(),
      addWords: {
        lists: [
          { id: 'default', name: 'General', createdAt: '', order: 0 },
          { id: 'list-1', name: 'HSK 1', createdAt: '', order: 1 },
        ],
        activeListId: 'default',
        words: [],
        listStats: {
          default: { due: 0, total: 3 },
          'list-1': { due: 2, total: 5 },
          __all__: { due: 2, total: 8 },
        },
        loading: true,
        error: false,
      },
    });
    renderWithProviders(<TestWords />, { store });
    await act(async () => {
      store.dispatch({ type: 'SET_WORDS', words: [] });
    });

    const chip = await screen.findByRole('button', { name: 'Test all lists · 2' });
    await user.click(chip);

    expect(mockedSwitchList).toHaveBeenCalledWith('__all__');
  });
});

describe('TestWords — chengyus in main test', () => {
  it('includes chengyu words (4+ characters) in the test session', async () => {
    const store = createTestStore({
      ...authenticatedState(),
      addWords: {
        lists: [{ id: 'default', name: 'General', createdAt: '', order: 0 }],
        activeListId: 'default',
        words: [dueWord(1, '一举两得', 2)],
        listStats: {},
        loading: false,
        error: false,
      },
    });
    renderWithProviders(<TestWords />, { store });
    await waitFor(() => {
      expect(screen.getByTestId('mock-test')).toBeInTheDocument();
      expect(screen.getByText(/一举两得/)).toBeInTheDocument();
    });
  });

  it('mixes chengyus and regular words in the same test session', async () => {
    const store = createTestStore({
      ...authenticatedState(),
      addWords: {
        lists: [{ id: 'default', name: 'General', createdAt: '', order: 0 }],
        activeListId: 'default',
        words: [dueWord(1, '你好', 2), dueWord(2, '一举两得', 2)],
        listStats: {},
        loading: false,
        error: false,
      },
    });
    renderWithProviders(<TestWords />, { store });
    await waitFor(() => {
      expect(screen.getByTestId('mock-test')).toBeInTheDocument();
    });
    // The mocked Test component renders all word simps joined by commas
    const testEl = screen.getByTestId('mock-test');
    expect(testEl.textContent).toContain('你好');
    expect(testEl.textContent).toContain('一举两得');
  });

  it('shows Practise when only chengyu words are in list', async () => {
    const store = createTestStore({
      ...authenticatedState(),
      addWords: {
        lists: [{ id: 'default', name: 'General', createdAt: '', order: 0 }],
        activeListId: 'default',
        words: [futureWord(1, '一举两得')],
        listStats: {},
        loading: false,
        error: false,
      },
    });
    renderWithProviders(<TestWords />, { store });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Practise' })).toBeInTheDocument();
    });
  });
});

describe('TestWords — new words enabled stage', () => {
  it('shows NewWords stage when level-1 words are due and newWordsEnabled is true (default)', async () => {
    const store = createTestStore({
      ...authenticatedState(),
      addWords: {
        lists: [{ id: 'default', name: 'General', createdAt: '', order: 0 }],
        activeListId: 'default',
        words: [dueWord(1, '你好', 1), dueWord(2, '学生', 1)],
        listStats: {},
        loading: false,
        error: false,
      },
    });
    renderWithProviders(<TestWords />, { store });

    await waitFor(() => {
      expect(screen.getByTestId('mock-new-words')).toBeInTheDocument();
    });
    // The stage has its own session bar, so the stepper is hidden
    expect(screen.queryByText('Learn')).not.toBeInTheDocument();
  });
});
