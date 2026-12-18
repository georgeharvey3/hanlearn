#!/usr/bin/env node
/**
 * PROTOTYPE (breakdown details). Fetches the Wiktionary glyph origin of each
 * character that has a breakdown file, from the per-word pages of kaikki.org,
 * and writes migration/components/source/wiktionary-glyphs.json:
 *
 *   { source, fetched, glyphs: { char: { liushu: string[], loan: bool, text } } }
 *
 * `liushu` holds the codes of the {{liushu}} templates (p, i, ic, psc, j, …).
 * `loan` is true when the entry names the character a phonetic loan (假借):
 * a liushu code j, the category "Han jiajie", the template "Han phonetically
 * borrowed", or "borrowed for" in its glyph text. `redirects` holds the
 * traditional forms that a simplified character's entry points to. `text` is the start of the
 * etymology text, where Wiktionary puts the glyph origin.
 *
 * Usage: node migration/fetch-glyph-origins.js [--resume] [--chars 娛变寉]
 *
 * --chars fetches only the characters given, again, and keeps every other
 * entry (#699). Then run fetch-glyph-sections.js with the same --chars.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(__dirname, 'components', 'source', 'wiktionary-glyphs.json');
const BREAKDOWNS = path.join(ROOT, 'web-client', 'public', 'breakdowns');
const BASE = 'https://kaikki.org/dictionary/Chinese/meaning';

// Each character with a breakdown file, and each character that one of its
// parts names (巽 and 巳 in 撰), so a part has an origin of its own.
const chars = new Set();
const walk = (node) => {
  if (node.c) chars.add(node.c);
  (node.p ?? []).forEach(walk);
};
for (const f of fs.readdirSync(BREAKDOWNS).filter((name) => /^[0-9a-f]+\.json$/.test(name))) {
  chars.add(String.fromCodePoint(parseInt(f, 16)));
  walk(JSON.parse(fs.readFileSync(path.join(BREAKDOWNS, f), 'utf8')));
}

const at = process.argv.indexOf('--chars');
const only = at > 0 ? Array.from(process.argv[at + 1] ?? '') : null;

const previous =
  (only || process.argv.includes('--resume')) && fs.existsSync(OUT)
    ? JSON.parse(fs.readFileSync(OUT, 'utf8')).glyphs
    : {};

const urlOf = (c) => {
  const q = encodeURIComponent(c);
  return `${BASE}/${q}/${q}/${q}.jsonl`;
};

async function glyphOf(c) {
  for (let attempt = 0; attempt < 3; attempt++) {
    // A dropped connection is retried like a failed response.
    const res = await fetch(urlOf(c), { headers: { 'User-Agent': 'hanlearn-build' } }).catch(() => null);
    if (res?.status === 404) return null;
    if (!res?.ok) {
      await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
      continue;
    }
    const lines = (await res.text()).split('\n').filter(Boolean).map((l) => JSON.parse(l));
    const liushu = new Set();
    let loan = false;
    let text = '';
    const redirects = new Set();
    for (const e of lines) {
      // A redirect can sit on an entry of any part of speech: kaikki.org gives
      // 变 a "character" entry that redirects to 變 (#699).
      for (const r of e.redirects ?? []) if (r !== c) redirects.add(r);
      for (const t of e.etymology_templates ?? []) {
        if (t.name === 'liushu' && t.args?.['1']) liushu.add(t.args['1']);
        if (t.name === 'categorize' && t.args?.['2'] === 'Han jiajie') loan = true;
        if (t.name === 'Han phonetically borrowed') loan = true;
      }
      if (!text && e.pos === 'character' && e.etymology_text) text = e.etymology_text.slice(0, 700);
    }
    if (liushu.has('j')) loan = true;
    if (/borrowed for/i.test(text.split('\n').slice(0, 3).join(' '))) loan = true;
    const glyph = { liushu: [...liushu], loan, text };
    if (redirects.size) glyph.redirects = [...redirects];
    return glyph;
  }
  throw new Error(`${c}: kaikki.org failed 3 times`);
}

async function main() {
  const glyphs = { ...previous };
  // An entry with no glyph data is fetched again: the first run kept no redirects.
  const empty = (g) => !g || (!g.text && !g.liushu.length && !g.redirects);
  const todo = only ?? [...chars].filter((c) => !(c in glyphs) || empty(glyphs[c]));
  let done = 0;
  const workers = Array.from({ length: 4 }, async () => {
    while (todo.length) {
      const c = todo.shift();
      glyphs[c] = await glyphOf(c);
      if (++done % 200 === 0) {
        console.log(`${done} fetched`);
        write(glyphs);
      }
    }
  });
  await Promise.all(workers);
  write(glyphs);
  const loans = Object.entries(glyphs).filter(([, g]) => g?.loan).length;
  console.log(`Done: ${Object.keys(glyphs).length} characters, ${loans} loans`);
}

function write(glyphs) {
  const sorted = Object.fromEntries(Object.entries(glyphs).sort(([a], [b]) => (a < b ? -1 : 1)));
  fs.writeFileSync(
    OUT,
    JSON.stringify(
      { source: `${BASE}/<char>/<char>/<char>.jsonl`, fetched: new Date().toISOString().slice(0, 10), glyphs: sorted },
      null,
      1,
    ) + '\n',
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
