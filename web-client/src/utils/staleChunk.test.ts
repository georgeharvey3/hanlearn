import { vi, describe, it, expect, beforeEach } from 'vitest';

const { mockReportError } = vi.hoisted(() => ({ mockReportError: vi.fn() }));
vi.mock('../services/errorReporting', () => ({ reportError: mockReportError }));

import {
  CHUNK_RELOAD_KEY,
  clearChunkReloadGuard,
  createPreloadErrorHandler,
  lazyRoute,
} from './staleChunk';

function memoryStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() {
      return values.size;
    },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => Array.from(values.keys())[index] ?? null,
    removeItem: (key) => void values.delete(key),
    setItem: (key, value) => void values.set(key, value),
  };
}

function preloadError(payload: Error) {
  return { payload, preventDefault: vi.fn() };
}

describe('createPreloadErrorHandler', () => {
  let storage: Storage;
  let reload: ReturnType<typeof vi.fn<() => void>>;

  beforeEach(() => {
    vi.clearAllMocks();
    storage = memoryStorage();
    reload = vi.fn<() => void>();
  });

  it('reloads on the first error and sends no report', () => {
    const handle = createPreloadErrorHandler({ storage, reload });
    const event = preloadError(new Error('Failed to fetch dynamically imported module'));

    handle(event);

    expect(event.preventDefault).toHaveBeenCalled();
    expect(reload).toHaveBeenCalledTimes(1);
    expect(mockReportError).not.toHaveBeenCalled();
  });

  it('reports an error that occurs again after the reload, and does not reload', () => {
    createPreloadErrorHandler({ storage, reload })(preloadError(new Error('first')));
    reload.mockClear();

    // The page after the reload: a new handler on the same tab storage.
    const error = new Error('Failed to fetch dynamically imported module');
    const event = preloadError(error);
    createPreloadErrorHandler({ storage, reload })(event);

    expect(reload).not.toHaveBeenCalled();
    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(mockReportError).toHaveBeenCalledWith(error, { feature: 'chunk-load' });
  });

  it('reloads again after a successful load cleared the guard', () => {
    createPreloadErrorHandler({ storage, reload })(preloadError(new Error('first')));
    clearChunkReloadGuard(storage);
    reload.mockClear();

    createPreloadErrorHandler({ storage, reload })(preloadError(new Error('next deploy')));

    expect(reload).toHaveBeenCalledTimes(1);
    expect(mockReportError).not.toHaveBeenCalled();
  });

  it('sends no report for a second error before the reload happens', () => {
    const handle = createPreloadErrorHandler({ storage, reload });
    handle(preloadError(new Error('the chunk')));
    const event = preloadError(new Error('its stylesheet'));

    handle(event);

    expect(event.preventDefault).toHaveBeenCalled();
    expect(reload).toHaveBeenCalledTimes(1);
    expect(mockReportError).not.toHaveBeenCalled();
  });

  it('reports and does not reload when the storage is unavailable', () => {
    const broken: Storage = {
      ...memoryStorage(),
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('SecurityError');
      },
    };
    const error = new Error('Failed to fetch dynamically imported module');

    createPreloadErrorHandler({ storage: broken, reload })(preloadError(error));

    expect(reload).not.toHaveBeenCalled();
    expect(mockReportError).toHaveBeenCalledWith(error, { feature: 'chunk-load' });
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

describe('lazyRoute', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('clears the guard when the route loads', async () => {
    sessionStorage.setItem(CHUNK_RELOAD_KEY, '1');
    const route = { default: () => null };

    await expect(lazyRoute(() => Promise.resolve(route))()).resolves.toBe(route);

    expect(sessionStorage.getItem(CHUNK_RELOAD_KEY)).toBeNull();
  });

  it('keeps the guard when a prevented error left the import empty', async () => {
    sessionStorage.setItem(CHUNK_RELOAD_KEY, '1');

    await lazyRoute(() => Promise.resolve(undefined))();

    expect(sessionStorage.getItem(CHUNK_RELOAD_KEY)).toBe('1');
  });
});
