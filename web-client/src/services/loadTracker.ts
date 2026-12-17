import { reportError } from './errorReporting';
import { loadConditions } from './loadConditions';
import { LOAD_TIMEOUT_MS } from '../utils/loadLimits';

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
 * Firestore is read with the lite SDK (#691): each read is one `fetch` that
 * holds no stream open, so a stalled stream no longer needs a reset of the
 * connection. A `fetch` has no time limit of its own, though, so one request
 * can still hang on a dead connection, and the limit stays.
 */

export { LOAD_SLOW_MS, LOAD_TIMEOUT_MS } from '../utils/loadLimits';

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
  // The open steps, in the order they started.
  const open = new Map<string, number>();
  let timedOut = false;
  let timeoutEventId: string | undefined;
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

  const step: Step = (stepName, work) => {
    if (timedOut) return halt();
    const stepStart = Date.now();
    open.set(stepName, stepStart);
    const promise = Promise.resolve(work());
    const settle = () => {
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

  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      timedOut = true;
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
          ...loadConditions(),
        },
      });
      if (timeoutEventId) unrecovered.set(loadKey, timeoutEventId);
      open.forEach((_, stepName) => stalled.add(stepName));
      if (stalled.size > 0) window.addEventListener('pagehide', onPageHide);
      reject(error);
    }, LOAD_TIMEOUT_MS);

    run(step).then(
      (value) => {
        if (timedOut) return;
        clearTimeout(timer);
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
        if (timedOut) return;
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}
