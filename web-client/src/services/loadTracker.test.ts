import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('./errorReporting', () => ({
  reportError: vi.fn(() => 'event-id'),
}));

vi.mock('firebase/firestore', () => ({
  disableNetwork: vi.fn(() => Promise.resolve()),
  enableNetwork: vi.fn(() => Promise.resolve()),
}));

vi.mock('../firebase/config', () => ({
  db: {},
  auth: {
    currentUser: {
      // The token was issued 10 minutes ago: it expires in 50.
      stsTokenManager: {
        get expirationTime() {
          return Date.now() + 50 * 60_000;
        },
      },
    },
  },
}));

import { disableNetwork, enableNetwork } from 'firebase/firestore';
import { reportError } from './errorReporting';
import { LOAD_RESET_MS, LOAD_TIMEOUT_MS, LoadTimeoutError, trackLoad } from './loadTracker';

const reported = vi.mocked(reportError);

/** The reports of one kind, by the start of their message. */
const reportsOf = (message: string) =>
  reported.mock.calls.filter(([error]) => (error as Error).message.startsWith(message));

/** A promise that never settles, like a request that hangs. */
const never = <T>() => new Promise<T>(() => {});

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

const options = { name: 'test-load', feature: 'test-feature' };

describe('trackLoad', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    reported.mockClear();
    vi.mocked(disableNetwork).mockClear();
    vi.mocked(enableNetwork).mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('gives the result of a load that finishes in time, and reports nothing', async () => {
    const result = trackLoad(options, (step) => step('words', () => Promise.resolve(['学'])));
    await expect(result).resolves.toEqual(['学']);
    vi.advanceTimersByTime(LOAD_TIMEOUT_MS * 2);
    expect(reported).not.toHaveBeenCalled();
  });

  it('passes a rejection through with no timeout event', async () => {
    const failure = new Error('permission-denied');
    const result = trackLoad(options, (step) => step('words', () => Promise.reject(failure)));
    await expect(result).rejects.toBe(failure);
    vi.advanceTimersByTime(LOAD_TIMEOUT_MS * 2);
    expect(reported).not.toHaveBeenCalled();
  });

  it('times out at 20 seconds and names the step that is still open', async () => {
    const result = trackLoad(options, async (step) => {
      await step('lists', () => Promise.resolve([]));
      return step('words', () => never());
    });
    const settled = expect(result).rejects.toBeInstanceOf(LoadTimeoutError);

    await vi.advanceTimersByTimeAsync(LOAD_TIMEOUT_MS - 1);
    expect(reportsOf('Load timed out')).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(1);
    await settled;

    expect(reportsOf('Load timed out')).toHaveLength(1);
    const [error, report] = reportsOf('Load timed out')[0];
    expect(error).toBeInstanceOf(LoadTimeoutError);
    expect(report).toMatchObject({ feature: 'test-feature', level: 'warning' });
    expect(report.context).toMatchObject({
      load: 'test-load',
      step: 'words',
      elapsedMs: LOAD_TIMEOUT_MS,
      // The reset at 8 seconds did not help: the load says so.
      restarted: true,
      online: true,
      standalone: false,
      authTokenAgeSeconds: 600,
    });
    expect(report.context).toHaveProperty('connectionType');
    expect(report.context).toHaveProperty('secondsSinceVisible');
  });

  it('discards a result that arrives after the timeout, and reports how long the step took', async () => {
    const words = deferred<string[]>();
    const applied = vi.fn();
    const result = trackLoad(options, async (step) => {
      const found = await step('words', () => words.promise);
      applied(found);
      return found;
    });
    const settled = expect(result).rejects.toBeInstanceOf(LoadTimeoutError);
    await vi.advanceTimersByTimeAsync(LOAD_TIMEOUT_MS);
    await settled;

    await vi.advanceTimersByTimeAsync(5_000);
    words.resolve(['学']);
    await vi.advanceTimersByTimeAsync(0);

    expect(applied).not.toHaveBeenCalled();
    const late = reportsOf('Load step settled after timeout');
    expect(late).toHaveLength(1);
    // The step of the attempt that the reset started.
    expect(late[0][1].context).toMatchObject({
      load: 'test-load',
      step: 'words',
      durationMs: LOAD_TIMEOUT_MS - LOAD_RESET_MS + 5_000,
      timeoutEventId: 'event-id',
    });
  });

  it('reports a step that fails after the timeout the same way', async () => {
    const words = deferred<string[]>();
    const settled = expect(
      trackLoad(options, (step) => step('words', () => words.promise)),
    ).rejects.toBeInstanceOf(LoadTimeoutError);
    await vi.advanceTimersByTimeAsync(LOAD_TIMEOUT_MS);
    await settled;

    words.reject(new Error('unavailable'));
    await vi.advanceTimersByTimeAsync(0);

    const late = reportsOf('Load step settled after timeout');
    expect(late).toHaveLength(1);
    expect(late[0][1].context).toMatchObject({ step: 'words' });
  });

  it('reports "never" when the page hides with the step still open', async () => {
    // The steps of the other tests that never settle listen for the page hide
    // too, so this load has a name of its own.
    const settled = expect(
      trackLoad({ ...options, name: 'hidden-load' }, (step) => step('words', () => never())),
    ).rejects.toBeInstanceOf(LoadTimeoutError);
    await vi.advanceTimersByTimeAsync(LOAD_TIMEOUT_MS);
    await settled;

    window.dispatchEvent(new Event('pagehide'));
    window.dispatchEvent(new Event('pagehide'));

    const late = reported.mock.calls
      .map(([, report]) => report.context)
      .filter((context) => context?.load === 'hidden-load' && 'durationMs' in context);
    expect(late).toEqual([expect.objectContaining({ step: 'words', durationMs: 'never' })]);
  });

  it('links a Retry that succeeds after a timeout to the timeout', async () => {
    const first = expect(
      trackLoad(options, (step) => step('words', () => never())),
    ).rejects.toBeInstanceOf(LoadTimeoutError);
    await vi.advanceTimersByTimeAsync(LOAD_TIMEOUT_MS);
    await first;

    await trackLoad(options, (step) => step('words', () => Promise.resolve([])));

    const recovered = reportsOf('Load recovered after timeout');
    expect(recovered).toHaveLength(1);
    expect(recovered[0][1]).toMatchObject({
      level: 'info',
      context: { load: 'test-load', timeoutEventId: 'event-id' },
    });

    // Only the first success after the timeout is reported.
    await trackLoad(options, (step) => step('words', () => Promise.resolve([])));
    expect(reportsOf('Load recovered after timeout')).toHaveLength(1);
  });

  it('links a success to a timeout only when it loads the same thing', async () => {
    const keyed = { ...options, name: 'keyed-load' };
    const first = expect(
      trackLoad({ ...keyed, key: 'word-1' }, (step) => step('word', never)),
    ).rejects.toBeInstanceOf(LoadTimeoutError);
    await vi.advanceTimersByTimeAsync(LOAD_TIMEOUT_MS);
    await first;

    await trackLoad({ ...keyed, key: 'word-2' }, (step) => step('word', () => Promise.resolve(2)));
    expect(reportsOf('Load recovered after timeout')).toHaveLength(0);

    await trackLoad({ ...keyed, key: 'word-1' }, (step) => step('word', () => Promise.resolve(1)));
    const recovered = reportsOf('Load recovered after timeout');
    expect(recovered).toHaveLength(1);
    expect(recovered[0][1]).toMatchObject({ level: 'info' });
  });

  it('does not start a step after the timeout', async () => {
    const lists = deferred<string[]>();
    const words = vi.fn(() => Promise.resolve([]));
    const settled = expect(
      trackLoad(options, async (step) => {
        await step('lists', () => lists.promise);
        return step('words', words);
      }),
    ).rejects.toBeInstanceOf(LoadTimeoutError);
    await vi.advanceTimersByTimeAsync(LOAD_TIMEOUT_MS);
    await settled;

    lists.resolve([]);
    await vi.advanceTimersByTimeAsync(0);
    expect(words).not.toHaveBeenCalled();
  });

  describe('a stalled step', () => {
    it('resets the connection at 8 seconds and loads again on the new one', async () => {
      const first = deferred<string[]>();
      const work = vi
        .fn<() => Promise<string[]>>()
        .mockReturnValueOnce(first.promise)
        .mockReturnValueOnce(Promise.resolve(['学']));
      const applied = vi.fn();
      const result = trackLoad({ ...options, name: 'stalled-load' }, async (step) => {
        const found = await step('words', work);
        applied(found);
        return found;
      });

      await vi.advanceTimersByTimeAsync(LOAD_RESET_MS - 1);
      expect(disableNetwork).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1);

      await expect(result).resolves.toEqual(['学']);
      expect(disableNetwork).toHaveBeenCalledTimes(1);
      expect(enableNetwork).toHaveBeenCalledTimes(1);
      expect(work).toHaveBeenCalledTimes(2);
      expect(reportsOf('Load stalled, connection reset')[0][1]).toMatchObject({
        level: 'warning',
        context: { load: 'stalled-load', openSteps: ['words'] },
      });
      expect(reportsOf('Load recovered after connection reset')).toHaveLength(1);

      // While the network was off, the first request answered from the cache.
      // Its answer goes nowhere.
      first.resolve([]);
      await vi.advanceTimersByTimeAsync(0);
      expect(applied).toHaveBeenCalledTimes(1);
      expect(applied).toHaveBeenCalledWith(['学']);
    });

    it('resets only once', async () => {
      const settled = expect(
        trackLoad({ ...options, name: 'stuck-load' }, (step) => step('words', () => never())),
      ).rejects.toBeInstanceOf(LoadTimeoutError);
      await vi.advanceTimersByTimeAsync(LOAD_TIMEOUT_MS);
      await settled;
      expect(disableNetwork).toHaveBeenCalledTimes(1);
    });

    it('does not reset for a load that finishes in time', async () => {
      await trackLoad(options, (step) => step('words', () => Promise.resolve([])));
      await vi.advanceTimersByTimeAsync(LOAD_TIMEOUT_MS);
      expect(disableNetwork).not.toHaveBeenCalled();
    });

    it("starts again a load that another load's reset caught mid-step", async () => {
      const lists = deferred<string[]>();
      const listsWork = vi
        .fn<() => Promise<string[]>>()
        .mockReturnValueOnce(lists.promise)
        .mockReturnValueOnce(Promise.resolve(['General']));
      // This load starts later, so its own 8 seconds are not up at the reset.
      const stuck = trackLoad({ ...options, name: 'first-load' }, (step) =>
        step('words', () => never()),
      ).catch(() => undefined);
      await vi.advanceTimersByTimeAsync(4_000);
      const other = trackLoad({ ...options, name: 'second-load' }, (step) =>
        step('lists', listsWork),
      );
      await vi.advanceTimersByTimeAsync(LOAD_RESET_MS - 4_000);

      await expect(other).resolves.toEqual(['General']);
      expect(listsWork).toHaveBeenCalledTimes(2);
      await vi.advanceTimersByTimeAsync(LOAD_TIMEOUT_MS);
      await stuck;
    });
  });
});
