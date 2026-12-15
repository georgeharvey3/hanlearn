/**
 * The time limits of a load that a screen waits on (#664). They are tunable
 * constants, not a decision for an ADR. services/loadTracker.ts applies them.
 * They live apart from it so that a loading component reads them without the
 * Firebase modules the tracker reports with.
 */

/** A screen shows "Still loading…" after this long. See hooks/useSlowLoad.ts. */
export const LOAD_SLOW_MS = 8_000;
/**
 * A load with a step still open after this long resets the connection of
 * Firestore and starts again (#670).
 */
export const LOAD_RESET_MS = 8_000;
/** A load that is still open after this long fails with a `LoadTimeoutError`. */
export const LOAD_TIMEOUT_MS = 20_000;
