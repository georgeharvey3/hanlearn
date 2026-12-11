import { vi, describe, it, expect, beforeEach } from 'vitest';

const { mockReportError } = vi.hoisted(() => ({ mockReportError: vi.fn() }));
vi.mock('../services/errorReporting', () => ({ reportError: mockReportError }));

import { CHUNK_RELOAD_KEY, clearChunkReloadGuard, createStaleChunkRecovery } from './staleChunk';

type GuardStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function memoryStorage(): GuardStorage {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    removeItem: (key) => void values.delete(key),
    setItem: (key, value) => void values.set(key, value),
  };
}

function preloadError(payload: Error) {
  return { payload, preventDefault: vi.fn() };
}

/** Resolves when the promise settles, or with 'pending' when it does not. */
function settled<T>(promise: Promise<T>): Promise<T | 'pending'> {
  return Promise.race([promise, new Promise<'pending'>((r) => setTimeout(() => r('pending'), 10))]);
}

const route = { default: () => null };

describe('stale chunk recovery', () => {
  let storage: GuardStorage;
  let reload: ReturnType<typeof vi.fn<() => void>>;
  // Each call is one page load on the same tab storage.
  const page = () => createStaleChunkRecovery({ storage, reload });

  beforeEach(() => {
    vi.clearAllMocks();
    storage = memoryStorage();
    reload = vi.fn<() => void>();
  });

  it('reloads on the first error and sends no report', () => {
    const event = preloadError(new Error('Failed to fetch dynamically imported module'));

    page().handlePreloadError(event);

    expect(event.preventDefault).toHaveBeenCalled();
    expect(reload).toHaveBeenCalledTimes(1);
    expect(mockReportError).not.toHaveBeenCalled();
  });

  it('reports an error that occurs again after the reload, and does not reload', () => {
    page().handlePreloadError(preloadError(new Error('first')));
    reload.mockClear();

    const error = new Error('Failed to fetch dynamically imported module');
    const event = preloadError(error);
    page().handlePreloadError(event);

    expect(reload).not.toHaveBeenCalled();
    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(mockReportError).toHaveBeenCalledWith(error, { feature: 'chunk-load' });
  });

  it('reloads again after a route loaded and cleared the guard', async () => {
    page().handlePreloadError(preloadError(new Error('first')));
    reload.mockClear();

    const repaired = page();
    await repaired.lazyRoute(() => Promise.resolve(route))();
    repaired.handlePreloadError(preloadError(new Error('next deploy')));

    expect(reload).toHaveBeenCalledTimes(1);
    expect(mockReportError).not.toHaveBeenCalled();
  });

  it('sends no report for a second error before the reload happens', () => {
    const recovery = page();
    recovery.handlePreloadError(preloadError(new Error('the chunk')));
    const event = preloadError(new Error('its stylesheet'));

    recovery.handlePreloadError(event);

    expect(event.preventDefault).toHaveBeenCalled();
    expect(reload).toHaveBeenCalledTimes(1);
    expect(mockReportError).not.toHaveBeenCalled();
  });

  it('reports and does not reload when the storage is unavailable', () => {
    storage = {
      ...memoryStorage(),
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('SecurityError');
      },
    };
    const error = new Error('Failed to fetch dynamically imported module');

    page().handlePreloadError(preloadError(error));

    expect(reload).not.toHaveBeenCalled();
    expect(mockReportError).toHaveBeenCalledWith(error, { feature: 'chunk-load' });
  });

  describe('lazyRoute', () => {
    it('returns the route and clears the guard', async () => {
      storage.setItem(CHUNK_RELOAD_KEY, '1');

      await expect(page().lazyRoute(() => Promise.resolve(route))()).resolves.toBe(route);

      expect(storage.getItem(CHUNK_RELOAD_KEY)).toBeNull();
    });

    it('waits for the reload when a prevented error left the import empty', async () => {
      const recovery = page();
      const load = recovery.lazyRoute(() => {
        recovery.handlePreloadError(preloadError(new Error('the chunk')));
        return Promise.resolve(undefined);
      });

      expect(await settled(load())).toBe('pending');
      expect(storage.getItem(CHUNK_RELOAD_KEY)).toBe('1');
    });

    it('keeps the guard when the route loads after its stylesheet failed', async () => {
      const recovery = page();
      const load = recovery.lazyRoute(() => {
        recovery.handlePreloadError(preloadError(new Error('the stylesheet')));
        return Promise.resolve(route);
      });

      expect(await settled(load())).toBe('pending');
      expect(storage.getItem(CHUNK_RELOAD_KEY)).toBe('1');
    });
  });
});

describe('clearChunkReloadGuard', () => {
  it('removes the guard', () => {
    const storage = memoryStorage();
    storage.setItem(CHUNK_RELOAD_KEY, '1');
    clearChunkReloadGuard(storage);
    expect(storage.getItem(CHUNK_RELOAD_KEY)).toBeNull();
  });
});
