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

/** Runs one request of a load as a named step. Pass a function to start the request only if the load is still open. */
export type Step = <S>(name: string, work: PromiseLike<S> | (() => PromiseLike<S>)) => Promise<S>;

/**
 * The step of a load that the tracker does not run: it only runs the request.
 * A service function that takes a `Step` uses it by default, so that a caller
 * outside a tracked load needs none.
 */
export const untracked: Step = (_name, work) =>
  Promise.resolve(typeof work === 'function' ? work() : work);

export interface LoadOptions {
  /**
   * The name of the load. A Retry runs the same name, so that a Retry that
   * recovers is linked to the timeout before it.
   */
  name: string;
  /** The `feature` tag of the screen, for the reports. */
  feature: string;
}

/** The timeout event of each load name, until a Retry of that name succeeds. */
const unrecovered = new Map<string, string>();

/** A promise that never settles: a step that ends after the timeout stops the load body here. */
const halt = <T>(): Promise<T> => new Promise<T>(() => {});

export function trackLoad<T>(options: LoadOptions, run: (step: Step) => Promise<T>): Promise<T> {
  const { name, feature } = options;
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
    const promise = Promise.resolve(typeof work === 'function' ? work() : work);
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
      if (timeoutEventId) unrecovered.set(name, timeoutEventId);
      open.forEach((_, stepName) => stalled.add(stepName));
      if (stalled.size > 0) window.addEventListener('pagehide', onPageHide);
      reject(error);
    }, LOAD_TIMEOUT_MS);

    run(step).then(
      (value) => {
        if (timedOut) return;
        clearTimeout(timer);
        const recovered = unrecovered.get(name);
        if (recovered) {
          unrecovered.delete(name);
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
