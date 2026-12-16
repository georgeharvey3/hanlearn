import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';

vi.mock('../../services/errorReporting', () => ({ reportError: vi.fn() }));
vi.mock('../../services/loadConditions', () => ({ loadConditions: () => ({}) }));
vi.mock('../../firebase/connection', () => ({
  connectionReady: vi.fn(() => null),
  resetFirestoreConnection: vi.fn(() => Promise.resolve()),
}));

import { resetFirestoreConnection } from '../../firebase/connection';
import { LOAD_RESET_MS, LOAD_TIMEOUT_MS } from '../../utils/loadLimits';
import { WordDirectionResults } from '../../types/models';
import { useResultsSave } from './useResultsSave';

const results: WordDirectionResults[] = [{ word_id: 1, directions: { MC: 'pass' } }];

/** A promise and the functions that settle it. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const flush = () => act(() => vi.advanceTimersByTimeAsync(0));

describe('useResultsSave', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(resetFirestoreConnection).mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('is idle until a session finishes, then saving, then saved', async () => {
    const save = deferred<void>();
    const run = vi.fn(() => save.promise);
    const { result } = renderHook(() => useResultsSave(run));
    expect(result.current.status).toBe('idle');

    act(() => result.current.start(results));
    expect(result.current.status).toBe('saving');
    expect(run).toHaveBeenCalledWith(results);

    save.resolve();
    await flush();
    expect(result.current.status).toBe('saved');
  });

  it('shows the failure of a save, and Retry saves again', async () => {
    const run = vi
      .fn<(r: WordDirectionResults[]) => Promise<void>>()
      .mockRejectedValueOnce(new Error('permission-denied'))
      .mockResolvedValueOnce(undefined);
    const { result } = renderHook(() => useResultsSave(run));

    act(() => result.current.start(results));
    await flush();
    expect(result.current.status).toBe('failed');

    act(() => result.current.retry());
    expect(result.current.status).toBe('saving');
    await flush();
    expect(result.current.status).toBe('saved');
    expect(run).toHaveBeenCalledTimes(2);
  });

  it('resets the connection at 8 seconds and fails the wait at 20', async () => {
    const run = vi.fn(() => new Promise<void>(() => {}));
    const { result } = renderHook(() => useResultsSave(run));

    act(() => result.current.start(results));
    await act(() => vi.advanceTimersByTimeAsync(LOAD_RESET_MS));
    expect(resetFirestoreConnection).toHaveBeenCalledTimes(1);
    expect(result.current.status).toBe('saving');

    await act(() => vi.advanceTimersByTimeAsync(LOAD_TIMEOUT_MS - LOAD_RESET_MS));
    expect(result.current.status).toBe('failed');
  });

  it('never writes twice: Retry waits for a save that is still open', async () => {
    const save = deferred<void>();
    const run = vi.fn(() => save.promise);
    const { result } = renderHook(() => useResultsSave(run));

    act(() => result.current.start(results));
    await act(() => vi.advanceTimersByTimeAsync(LOAD_TIMEOUT_MS));
    expect(result.current.status).toBe('failed');

    act(() => result.current.retry());
    expect(run).toHaveBeenCalledTimes(1);
    // Retry gives the open save a fresh connection.
    expect(resetFirestoreConnection).toHaveBeenCalledTimes(2);

    save.resolve();
    await flush();
    expect(result.current.status).toBe('saved');
  });

  it('shows the summary when a save that took too long lands after all', async () => {
    const save = deferred<void>();
    const { result } = renderHook(() => useResultsSave(() => save.promise));

    act(() => result.current.start(results));
    await act(() => vi.advanceTimersByTimeAsync(LOAD_TIMEOUT_MS));
    expect(result.current.status).toBe('failed');

    save.resolve();
    await flush();
    expect(result.current.status).toBe('saved');
  });

  it('runs once more by itself when its reads failed during the reset', async () => {
    const first = deferred<void>();
    const run = vi
      .fn<(r: WordDirectionResults[]) => Promise<void>>()
      .mockReturnValueOnce(first.promise)
      .mockResolvedValueOnce(undefined);
    const { result } = renderHook(() => useResultsSave(run));

    act(() => result.current.start(results));
    await act(() => vi.advanceTimersByTimeAsync(LOAD_RESET_MS));
    // getDocFromServer fails while the network is off.
    first.reject(new Error('unavailable'));
    await flush();

    expect(run).toHaveBeenCalledTimes(2);
    expect(result.current.status).toBe('saved');
  });
});
