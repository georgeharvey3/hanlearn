import { reportError } from '../services/errorReporting';

/**
 * Recovery from a stale chunk.
 *
 * A deploy removes the chunks of the build before it. A page that is still on
 * the old build then fails to import a lazy route, and Vite fires
 * `vite:preloadError`. One reload gets the new `index.html` and its chunks,
 * so the learner never sees the broken screen.
 *
 * A guard in `sessionStorage` allows one reload per tab. If the error occurs
 * again after the reload, the deploy itself is broken: the app does not reload
 * again, and it reports the error. A stale chunk that the reload repaired is
 * not a fault, so it sends no report. A route chunk that loads clears the
 * guard (`lazyRoute`), so the next deploy can reload again (#646).
 */

export const CHUNK_RELOAD_KEY = 'chunkReloadAttempt';

interface PreloadErrorEvent {
  payload: unknown;
  preventDefault(): void;
}

interface Dependencies {
  storage: Storage;
  reload: () => void;
}

/** Whether a reload was already tried in this tab, or null when storage fails. */
function readGuard(storage: Storage): boolean | null {
  try {
    return storage.getItem(CHUNK_RELOAD_KEY) !== null;
  } catch {
    return null;
  }
}

function writeGuard(storage: Storage): boolean {
  try {
    storage.setItem(CHUNK_RELOAD_KEY, '1');
    return true;
  } catch {
    return false;
  }
}

export function createPreloadErrorHandler({ storage, reload }: Dependencies) {
  // One failed import can fire more than one event (the chunk and its
  // stylesheet). All of them before the reload belong to the first error.
  let reloading = false;

  return (event: PreloadErrorEvent): void => {
    if (reloading) {
      event.preventDefault();
      return;
    }

    // Without a guard that persists, a reload could loop. Report instead.
    if (readGuard(storage) === false && writeGuard(storage)) {
      reloading = true;
      event.preventDefault();
      reload();
      return;
    }

    reportError(event.payload, { feature: 'chunk-load' });
  };
}

export function clearChunkReloadGuard(storage: Storage): void {
  try {
    storage.removeItem(CHUNK_RELOAD_KEY);
  } catch {
    // Nothing to clear when storage is unavailable: no guard was written.
  }
}

/** Wraps the import of a lazy route, so that a successful load clears the guard. */
export function lazyRoute<T>(load: () => Promise<T>): () => Promise<T> {
  return () =>
    load().then((module) => {
      // A prevented preload error resolves the import to undefined while the
      // reload is pending. That is no load, and the guard must stay.
      if (module) clearChunkReloadGuard(sessionStorage);
      return module;
    });
}

/** Listens for stale chunks for the life of the page. */
export function installStaleChunkRecovery(): void {
  window.addEventListener(
    'vite:preloadError',
    createPreloadErrorHandler({
      storage: sessionStorage,
      reload: () => window.location.reload(),
    }),
  );
}
