import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const json = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
const missing = () => new Response('', { status: 404 });

// The meaning tree file of 為, and the breakdown that the service makes of it.
const 為tree = {
  c: '為',
  s: [0, 1, 2, 3],
  kind: 'unclear',
  parts: [{ c: '爫', s: [0, 1, 2, 3], l: 'claw', kind: 'picture', role: 'meaning' }],
};
const 為 = {
  c: '為',
  p: [{ c: '爫', s: [0, 1, 2, 3], l: 'claw', o: { k: 'pictographic' }, r: 'meaning' }],
  o: { k: 'unclear' },
};

/** A fetch that serves the given files by path, and a 404 for any other. */
const serve = (files: Record<string, unknown>) =>
  vi.fn(async (url: string) => (url in files ? json(files[url]) : missing()));

/** A fresh module each test: the service keeps the files of the session. */
const load = async () => (await import('./breakdownService')).breakdownOf;

describe('breakdownOf', () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => vi.unstubAllGlobals());

  it('gives a variant with no file the breakdown of its standard form, and names it', async () => {
    vi.stubGlobal(
      'fetch',
      serve({ '/meaning-tree/70ba.json': 為tree, '/breakdowns/variants.json': { 爲: '為' } }),
    );
    const breakdownOf = await load();

    expect(await breakdownOf('爲')).toEqual({ ...為, c: '爲', v: '為' });
  });

  it('gives no breakdown to a character with no file that is no variant', async () => {
    vi.stubGlobal('fetch', serve({ '/breakdowns/variants.json': { 爲: '為' } }));
    const breakdownOf = await load();

    expect(await breakdownOf('龘')).toEqual({ c: '龘', p: null });
  });

  it('fetches the variants only for a character with no file of its own', async () => {
    const fetch = serve({ '/meaning-tree/70ba.json': 為tree });
    vi.stubGlobal('fetch', fetch);
    const breakdownOf = await load();

    expect(await breakdownOf('為')).toEqual(為);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
