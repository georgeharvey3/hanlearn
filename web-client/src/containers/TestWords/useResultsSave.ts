import { useCallback, useEffect, useRef, useState } from 'react';

import { WordDirectionResults } from '../../types/models';
import { reportError } from '../../services/errorReporting';
import { loadConditions } from '../../services/loadConditions';
import { connectionReady, resetFirestoreConnection } from '../../firebase/connection';
import { LOAD_RESET_MS, LOAD_TIMEOUT_MS } from '../../utils/loadLimits';

/**
 * The save of a finished session, which the finish screen waits for (#670).
 *
 * Before, the session saved in the background and the summary showed at once.
 * A save that hung on a dead connection never ended, no toast came, and the
 * learner went back to the Dashboard and lost the session. Now the summary
 * shows only once the save is done. A save that fails, or is still open after
 * `LOAD_TIMEOUT_MS`, shows Retry and a way back to the Dashboard.
 *
 * Retry never writes a session twice. A save that is still open is the same
 * write, waiting in the SDK, so Retry resets the connection and waits for it
 * again. Only a save that failed, which wrote nothing, runs again.
 *
 * A save still open after `LOAD_RESET_MS` resets the connection once, as a
 * load does. Its reads then fail rather than answer from the cache, so it runs
 * again by itself on the new connection. A rare cost: if the server had
 * already applied a batch whose answer the reset lost, the SDK sends it again,
 * and the increments of that day's `reviewStats` count the session twice. The
 * reschedules are absolute values, so the words are right either way.
 */
export type SaveStatus = 'idle' | 'saving' | 'failed' | 'saved';

export interface ResultsSave {
  status: SaveStatus;
  /** Save the results of a session that has just finished. */
  start: (results: WordDirectionResults[]) => void;
  /** Wait for the save again, after it failed or took too long. */
  retry: () => void;
}

export function useResultsSave(
  save: (results: WordDirectionResults[]) => Promise<unknown>,
): ResultsSave {
  const [status, setStatus] = useState<SaveStatus>('idle');
  const results = useRef<WordDirectionResults[] | null>(null);
  // The save that is still open. A failed one is cleared, so the next wait runs again.
  const pending = useRef<Promise<unknown> | null>(null);
  // Each wait has an id; only the latest one sets the status.
  const waitId = useRef(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      // Nothing waits any more. An open save still finishes in the background,
      // and its toast says so.
      waitId.current++;
    };
  }, []);

  const run = useCallback((): Promise<unknown> => {
    if (!pending.current) {
      const toSave = results.current ?? [];
      const ready = connectionReady();
      const attempt = ready ? ready.then(() => save(toSave)) : save(toSave);
      pending.current = attempt;
      attempt.catch(() => {
        if (pending.current === attempt) pending.current = null;
      });
    }
    return pending.current;
  }, [save]);

  const wait = useCallback(() => {
    const id = ++waitId.current;
    const startedAt = Date.now();
    setStatus('saving');
    let reset = false;

    const resetTimer = setTimeout(() => {
      reset = true;
      reportError(new Error('Save stalled, connection reset'), {
        feature: 'words',
        level: 'warning',
        context: { elapsedMs: Date.now() - startedAt, ...loadConditions() },
      });
      void resetFirestoreConnection().catch((error) => reportError(error, { feature: 'words' }));
    }, LOAD_RESET_MS);

    const limitTimer = setTimeout(() => {
      if (waitId.current !== id) return;
      reportError(new Error('Save timed out'), {
        feature: 'words',
        level: 'warning',
        context: { elapsedMs: Date.now() - startedAt, reset, ...loadConditions() },
      });
      setStatus('failed');
    }, LOAD_TIMEOUT_MS);

    const finish = (next: SaveStatus) => {
      clearTimeout(resetTimer);
      clearTimeout(limitTimer);
      if (waitId.current === id && mounted.current) setStatus(next);
    };

    run()
      // A save that failed while the connection was reset ran its reads on a
      // network that was off. It wrote nothing, so it runs once more.
      .catch((error) => {
        if (reset) return run();
        throw error;
      })
      .then(
        () => finish('saved'),
        () => finish('failed'),
      );
  }, [run]);

  const start = useCallback(
    (toSave: WordDirectionResults[]) => {
      results.current = toSave;
      pending.current = null;
      wait();
    },
    [wait],
  );

  const retry = useCallback(() => {
    // A save that is still open is waiting on the connection: give it a new one.
    if (pending.current) {
      void resetFirestoreConnection().catch((error) => reportError(error, { feature: 'words' }));
    }
    wait();
  }, [wait]);

  return { status, start, retry };
}
