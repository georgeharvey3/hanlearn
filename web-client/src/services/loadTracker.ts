import { reportError } from './errorReporting';
import { loadConditions } from './loadConditions';
import { LOAD_RESET_MS, LOAD_TIMEOUT_MS } from '../utils/loadLimits';
import {
  connectionReady,
  onConnectionReset,
  resetFirestoreConnection,
} from '../firebase/connection';

/**
 * One time limit for each load that a screen waits on (#664).
 *
 * A request to Firestore, a callable or a static file has no time limit of its
 * own. When one never settles, the load never fails, no catch block runs, and
 * the screen spins forever with nothing in Sentry. The tracker runs a load as a
 * sequence of named steps under one clock. The load gives its result, its
 * rejection, or a `LoadTimeoutError` at `LOAD_TIMEOUT_MS`. A screen shows the
 * same error with Retry for a rejection and for a timeout; Sentry tells the two
 * apart.
 *
 * A timeout reports a warning that names the step still open and the
 * conditions around it, so that the first real hang tells us its cause. A
 * step that settles later sends a second event with its duration, or "never"
 * when the page hides first. Its result is discarded: the load body stops at
 * that step, so a late result never replaces the screen.
 *
 * Every hang seen so far was a Firestore request on an iPhone that waited
 * about 30 seconds on a dead connection and then finished on its own. So a
 * step still open at `LOAD_RESET_MS` resets the connection of Firestore and
 * the load starts again, once, on the fresh one (#670). The timeout still
 * counts from the first start.
 */

export { LOAD_RESET_MS, LOAD_SLOW_MS, LOAD_TIMEOUT_MS } from '../utils/loadLimits';

export class LoadTimeoutError extends Error {
  constructor(
    readonly load: string,
    readonly step: string | null,
  ) {
    super(`Load timed out: ${load}${step ? ` (${step})` : ''}`);
    this.name = 'LoadTimeoutError';
  }
}

/**
 * Runs one request of a load as a named step. The step starts the request, so
 * a step that comes after the timeout starts nothing.
 */
export type Step = <S>(name: string, work: () => PromiseLike<S>) => Promise<S>;

/**
 * The step of a load that the tracker does not run: it only runs the request.
 * A service function that takes a `Step` uses it by default, so that a caller
 * outside a tracked load needs none.
 */
export const untracked: Step = (_name, work) => Promise.resolve(work());

export interface LoadOptions {
  /**
   * The name of the load. A Retry runs the same name, so that a Retry that
   * recovers is linked to the timeout before it.
   */
  name: string;
  /**
   * What the load is for, when a name loads more than one thing: the word of
   * the word page, the list of the Dashboard. A success is linked to a timeout
   * only when it loads the same thing, so it is a Retry, not a new load.
   */
  key?: string;
  /** The `feature` tag of the screen, for the reports. */
  feature: string;
}

/** The timeout event of each load name and key, until a Retry of that load succeeds. */
const unrecovered = new Map<string, string>();

/** A promise that never settles: a step that ends after the timeout stops the load body here. */
const halt = <T>(): Promise<T> => new Promise<T>(() => {});

export function trackLoad<T>(options: LoadOptions, run: (step: Step) => Promise<T>): Promise<T> {
  const { name, feature } = options;
  const loadKey = options.key === undefined ? name : `${name}:${options.key}`;
  const startedAt = Date.now();
  // The open steps of the running attempt, in the order they started.
  let open = new Map<string, number>();
  // The running attempt. A reset of the connection drops it and starts the next.
  let attempt = 0;
  let finished = false;
  let timedOut = false;
  let timeoutEventId: string | undefined;
  // The event of the reset this load asked for, or of the reset that restarted it.
  let resetEventId: string | undefined;
  let restarted = false;
  // The steps still open at the timeout, reported as "never" if the page hides first.
  const stalled = new Set<string>();

  const reportLate = (step: string, durationMs: number | 'never') => {
    stalled.delete(step);
    if (stalled.size === 0) window.removeEventListener('pagehide', onPageHide);
    reportError(new Error(`Load step settled after timeout: ${name} (${step})`), {
      feature,
      level: 'warning',
      context: { load: name, step, durationMs, timeoutEventId },
    });
  };

  function onPageHide() {
    for (const step of Array.from(stalled)) reportLate(step, 'never');
  }

  const makeStep = (id: number): Step => {
    const current = () => id === attempt && !timedOut;
    const begin = <S>(stepName: string, work: () => PromiseLike<S>): Promise<S> => {
      if (!current()) return halt();
      const stepStart = Date.now();
      open.set(stepName, stepStart);
      const promise = Promise.resolve(work());
      const settle = () => {
        // A step of an attempt that a reset dropped may have answered from the
        // cache: its result goes nowhere, and it is not reported.
        if (id !== attempt) return false;
        open.delete(stepName);
        if (!timedOut) return true;
        if (stalled.has(stepName)) reportLate(stepName, Date.now() - stepStart);
        return false;
      };
      return promise.then(
        (value) => (settle() ? value : halt()),
        (error) => (settle() ? Promise.reject(error) : halt()),
      );
    };
    // A step that would start while the network is off waits for it to come
    // back, so that it does not answer from the cache.
    return (stepName, work) => {
      const ready = connectionReady();
      return ready ? ready.then(() => begin(stepName, work)) : begin(stepName, work);
    };
  };

  return new Promise<T>((resolve, reject) => {
    const done = () => {
      finished = true;
      clearTimeout(timer);
      clearTimeout(stallTimer);
      unsubscribe();
    };

    const startAttempt = () => {
      const id = ++attempt;
      open = new Map();
      run(makeStep(id)).then(
        (value) => {
          if (id !== attempt || timedOut || finished) return;
          done();
          if (restarted) {
            reportError(new Error(`Load recovered after connection reset: ${name}`), {
              feature,
              level: 'info',
              context: { load: name, elapsedMs: Date.now() - startedAt, resetEventId },
            });
          }
          const recovered = unrecovered.get(loadKey);
          if (recovered) {
            unrecovered.delete(loadKey);
            reportError(new Error(`Load recovered after timeout: ${name}`), {
              feature,
              level: 'info',
              context: { load: name, timeoutEventId: recovered },
            });
          }
          resolve(value);
        },
        (error) => {
          if (id !== attempt || timedOut || finished) return;
          done();
          reject(error);
        },
      );
    };

    // Each reset of the connection, this load's own or another's, drops the
    // running attempt: its steps may answer from the cache while the network
    // is off. The next attempt starts once the network is back.
    const unsubscribe = onConnectionReset(() => {
      if (finished || timedOut) return;
      restarted = true;
      attempt++;
      open = new Map();
      void Promise.resolve(connectionReady()).then(() => {
        if (!finished && !timedOut) startAttempt();
      });
    });

    // A step still open at this point has most likely stalled on a connection
    // that is no longer there (#670). The load asks for a fresh one, once.
    const stallTimer = setTimeout(() => {
      if (finished || restarted || open.size === 0) return;
      resetEventId = reportError(new Error(`Load stalled, connection reset: ${name}`), {
        feature,
        level: 'warning',
        context: {
          load: name,
          openSteps: Array.from(open.keys()),
          elapsedMs: Date.now() - startedAt,
          ...loadConditions(),
        },
      });
      void resetFirestoreConnection().catch((error) => reportError(error, { feature }));
    }, LOAD_RESET_MS);

    const timer = setTimeout(() => {
      timedOut = true;
      finished = true;
      clearTimeout(stallTimer);
      unsubscribe();
      const openStep = open.keys().next().value ?? null;
      const error = new LoadTimeoutError(name, openStep);
      timeoutEventId = reportError(error, {
        feature,
        level: 'warning',
        context: {
          load: name,
          step: openStep,
          openSteps: Array.from(open.keys()),
          elapsedMs: Date.now() - startedAt,
          restarted,
          ...loadConditions(),
        },
      });
      if (timeoutEventId) unrecovered.set(loadKey, timeoutEventId);
      open.forEach((_, stepName) => stalled.add(stepName));
      if (stalled.size > 0) window.addEventListener('pagehide', onPageHide);
      reject(error);
    }, LOAD_TIMEOUT_MS);

    startAttempt();
  });
}
