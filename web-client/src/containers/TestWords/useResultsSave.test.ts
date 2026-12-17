import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';

vi.mock('../../services/errorReporting', () => ({ reportError: vi.fn() }));
vi.mock('../../services/loadConditions', () => ({ loadConditions: () => ({}) }));

import { LOAD_TIMEOUT_MS } from '../../utils/loadLimits';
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
    expect(run).toHaveBeenCalledWith(results, expect.any(String));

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

  it('gives a Retry the session id of the first save, and a new session a new one', async () => {
    const run = vi
      .fn<(r: WordDirectionResults[], sessionId: string) => Promise<void>>()
      .mockRejectedValueOnce(new Error('Failed to fetch'))
      .mockResolvedValue(undefined);
    const { result } = renderHook(() => useResultsSave(run));

    act(() => result.current.start(results));
    await flush();
    act(() => result.current.retry());
    await flush();
    act(() => result.current.start(results));
    await flush();

    const [first, retried, next] = run.mock.calls.map(([, sessionId]) => sessionId);
    // The guard of the session refuses a second commit of the same id (#691).
    expect(retried).toBe(first);
    expect(next).not.toBe(first);
  });

  it('fails the wait at 20 seconds', async () => {
    const run = vi.fn(() => new Promise<void>(() => {}));
    const { result } = renderHook(() => useResultsSave(run));

    act(() => result.current.start(results));
    await act(() => vi.advanceTimersByTimeAsync(LOAD_TIMEOUT_MS - 1));
    expect(result.current.status).toBe('saving');

    await act(() => vi.advanceTimersByTimeAsync(1));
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
});
