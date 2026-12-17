import { useCallback, useEffect, useRef, useState } from 'react';

import { WordDirectionResults } from '../../types/models';
import { reportError } from '../../services/errorReporting';
import { loadConditions } from '../../services/loadConditions';
import { LOAD_TIMEOUT_MS } from '../../utils/loadLimits';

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
 * write, so Retry waits for it again. Only a save that failed runs again, with
 * the session id of the first save. A failed save can still have reached the
 * server, when only its answer was lost: the guard document of that id then
 * refuses the second commit, and `finishTest` counts it as saved (#691).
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
  save: (results: WordDirectionResults[], sessionId: string) => Promise<unknown>,
): ResultsSave {
  const [status, setStatus] = useState<SaveStatus>('idle');
  const results = useRef<WordDirectionResults[] | null>(null);
  // The id of the finished session, the same for each Retry of its save.
  const sessionId = useRef('');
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
      const attempt = save(results.current ?? [], sessionId.current);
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

    const limitTimer = setTimeout(() => {
      if (waitId.current !== id) return;
      reportError(new Error('Save timed out'), {
        feature: 'words',
        level: 'warning',
        context: { elapsedMs: Date.now() - startedAt, ...loadConditions() },
      });
      setStatus('failed');
    }, LOAD_TIMEOUT_MS);

    const finish = (next: SaveStatus) => {
      clearTimeout(limitTimer);
      if (waitId.current === id && mounted.current) setStatus(next);
    };

    run().then(
      () => finish('saved'),
      () => finish('failed'),
    );
  }, [run]);

  const start = useCallback(
    (toSave: WordDirectionResults[]) => {
      results.current = toSave;
      sessionId.current = crypto.randomUUID();
      pending.current = null;
      wait();
    },
    [wait],
  );

  const retry = useCallback(() => wait(), [wait]);

  return { status, start, retry };
}
