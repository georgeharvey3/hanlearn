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
 * guard, so the next deploy can reload again (#646).
 */

export const CHUNK_RELOAD_KEY = 'chunkReloadAttempt';

type GuardStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

interface PreloadErrorEvent {
  payload: unknown;
  preventDefault(): void;
}

interface Dependencies {
  storage: GuardStorage;
  reload: () => void;
}

/** Whether a reload was already tried in this tab, or null when storage fails. */
function readGuard(storage: GuardStorage): boolean | null {
  try {
    return storage.getItem(CHUNK_RELOAD_KEY) !== null;
  } catch {
    return null;
  }
}

function writeGuard(storage: GuardStorage): boolean {
  try {
    storage.setItem(CHUNK_RELOAD_KEY, '1');
    return true;
  } catch {
    return false;
  }
}

export function clearChunkReloadGuard(storage: GuardStorage): void {
  try {
    storage.removeItem(CHUNK_RELOAD_KEY);
  } catch {
    // Nothing to clear when storage is unavailable: no guard was written.
  }
}

export function createStaleChunkRecovery({ storage, reload }: Dependencies) {
  // Set from the first error until the page unloads. One failed import can
  // fire more than one event (the chunk and its stylesheet), and all of them
  // belong to the first error.
  let reloading = false;

  function handlePreloadError(event: PreloadErrorEvent): void {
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
  }

  /** Wraps the import of a lazy route, so that a successful load clears the guard. */
  function lazyRoute<T>(load: () => Promise<T>): () => Promise<T> {
    return () =>
      load().then((module) => {
        // While the reload is pending, the guard must stay: a route that
        // loads without its stylesheet is no repair. A prevented error also
        // resolves the import to undefined, which React.lazy cannot render,
        // so the route waits in Suspense for the reload.
        if (reloading) return new Promise<T>(() => {});
        if (module) clearChunkReloadGuard(storage);
        return module;
      });
  }

  return { handlePreloadError, lazyRoute };
}

// Reads sessionStorage only when it is used: in some browsers the property
// itself throws, and the module must still load.
const tabStorage: GuardStorage = {
  getItem: (key) => sessionStorage.getItem(key),
  setItem: (key, value) => sessionStorage.setItem(key, value),
  removeItem: (key) => sessionStorage.removeItem(key),
};

const recovery = createStaleChunkRecovery({
  storage: tabStorage,
  reload: () => window.location.reload(),
});

export const lazyRoute = recovery.lazyRoute;

/** Listens for stale chunks for the life of the page. */
export function installStaleChunkRecovery(): void {
  window.addEventListener('vite:preloadError', recovery.handlePreloadError);
}
