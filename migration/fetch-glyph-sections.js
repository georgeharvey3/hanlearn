#!/usr/bin/env node
/**
 * PROTOTYPE (breakdown details). Adds the "Glyph origin" section of
 * Wiktionary to the entries of migration/components/source/wiktionary-glyphs.json
 * that have no type tag.
 *
 * kaikki.org keeps only the "Etymology" section of a Chinese entry. Many
 * pages give the origin of the character in a "Glyph origin" section of its
 * own (隙: {{Han compound|阜|𡭴|ls=psc|c1=s|c2=p|t1=mound}}), so
 * fetch-glyph-origins.js never sees it. This script reads that section from
 * the Wiktionary API, 50 pages for each request, and writes into each entry:
 *
 * - `liushu`: the codes of its {{Han compound}} (ls=) and {{liushu}} templates
 * - `text`: the section as plain text, then the old etymology text
 * - `section`: true
 *
 * It also adds the target of each {{zh-see}} template to `redirects`.
 *
 * Usage: node migration/fetch-glyph-sections.js [--chars 变仅将]
 *
 * --chars reads only the characters given (#699).
 */
const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, 'components', 'source', 'wiktionary-glyphs.json');
const API = 'https://en.wiktionary.org/w/api.php';
const USER_AGENT = 'hanlearn-build/1.0 (character origin prototype)';

/** The names of the type codes, as Wiktionary writes them. */
const LIUSHU = {
  p: 'Pictogram (象形)',
  i: 'Ideogram (指事)',
  ic: 'Ideogrammic compound (會意)',
  psc: 'Phono-semantic compound (形聲)',
  j: 'Phonetic loan (假借)',
};
const ROLE = { s: 'semantic', p: 'phonetic' };

/** The templates of `text` at the top level: [name, positional args, named args, start, end]. */
function templatesOf(text) {
  const out = [];
  let depth = 0;
  let start = -1;
  for (let i = 0; i < text.length - 1; i++) {
    if (text[i] === '{' && text[i + 1] === '{') {
      if (depth === 0) start = i;
      depth++;
      i++;
    } else if (text[i] === '}' && text[i + 1] === '}') {
      depth--;
      i++;
      if (depth === 0 && start >= 0) {
        const body = text.slice(start + 2, i - 1);
        // Split on the pipes of this template only, not of a template inside it.
        const fields = [];
        let d = 0;
        let field = '';
        for (let j = 0; j < body.length; j++) {
          const two = body.slice(j, j + 2);
          if (two === '{{' || two === '[[') d++;
          if (two === '}}' || two === ']]') d--;
          if (body[j] === '|' && d === 0) {
            fields.push(field);
            field = '';
          } else field += body[j];
        }
        fields.push(field);
        const [name, ...rest] = fields.map((f) => f.trim());
        const positional = [];
        const named = {};
        for (const f of rest) {
          const m = /^([a-z0-9_-]+)\s*=\s*([\s\S]*)$/i.exec(f);
          if (m) named[m[1]] = m[2];
          else positional.push(f);
        }
        out.push({ name, positional, named, start, end: i + 1 });
      }
    }
  }
  return out;
}

/** {{Han compound|阜|𡭴|ls=psc|c1=s|c2=p|t1=mound}} as "semantic 阜 (“mound”) + phonetic 𡭴". */
function hanCompoundText(t) {
  const parts = t.positional.map((c, i) => {
    const n = i + 1;
    const role = ROLE[t.named[`c${n}`]];
    const gloss = t.named[`t${n}`];
    return [role, c, gloss ? `(“${gloss}”)` : ''].filter(Boolean).join(' ');
  });
  const type = LIUSHU[t.named.ls];
  return (type ? `${type}: ` : '') + parts.join(' + ');
}

/**
 * {{Han simp|讀|f=言|t=讠|f2=賣|t2=卖}} as "Simplified from 讀 (言 → 讠 and 賣 →
 * 卖)", the text that Wiktionary shows. A part that becomes nothing (開: f=門,
 * t=&nbsp;) shows as ∅.
 */
function hanSimpText(t) {
  const changes = ['', '2', '3']
    .filter((n) => t.named[`f${n}`])
    .map((n) => `${t.named[`f${n}`]} → ${(t.named[`t${n}`] ?? '').replace(/&nbsp;/g, ' ').trim() || '∅'}`);
  return `Simplified from ${t.positional[0] ?? ''}` + (changes.length ? ` (${changes.join(' and ')})` : '');
}

/** One template as plain text: its link text, or nothing. */
function templateText(t) {
  const name = t.name.toLowerCase();
  if (name === 'han compound') return hanCompoundText(t);
  if (name === 'han simp') return hanSimpText(t);
  if (name === 'liushu') return LIUSHU[t.positional[0]] ?? '';
  if (['m', 'l', 'm-lite', 'l-lite'].includes(name)) {
    const word = (t.positional[1] ?? '').replace(/\/\/.*$/, '');
    const gloss = t.named.t ?? t.named.gloss ?? t.positional[3];
    return gloss ? `${word} (“${gloss}”)` : word;
  }
  if (['zh-l', 'och-l', 'lw', 'zh-w'].includes(name)) {
    const word = (name === 'lw' ? t.positional[1] : t.positional[0]) ?? '';
    const gloss = name === 'lw' ? undefined : t.positional[1];
    return gloss ? `${word.replace(/\/.*$/, '')} (“${gloss}”)` : word.replace(/\/.*$/, '');
  }
  if (name === 'w') return t.positional[1] ?? t.positional[0] ?? '';
  if (name === 'gloss' || name === 'q' || name === 'i') return `(${t.positional[0] ?? ''})`;
  return '';
}

/** The wikitext of a section as plain text. */
function plainText(wikitext) {
  let text = wikitext
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref[\s\S]*?(?:\/>|<\/ref>)/g, '')
    // A heading inside the section (====References====) ends it.
    .replace(/^=+[^=\n]+=+\s*$[\s\S]*/m, '')
    // Sub-headings of a definition list ("; Etymology 1") are no text.
    .replace(/^;.*$/gm, '');
  text = withoutFiles(text);
  const templates = templatesOf(text);
  for (const t of templates.reverse()) text = text.slice(0, t.start) + templateText(t) + text.slice(t.end);
  return text
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
    .replace(/'''?/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&ndash;/g, '–')
    .replace(/&mdash;/g, '—')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/^[*:#]+\s*/gm, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/ +([.,;:])/g, '$1')
    .split('\n')
    .map((line) => line.trim().replace(/^[.,;:]\s*/, ''))
    // A line that a removed template leaves empty ("." or "()").
    .filter((line) => line && !/^[\s.,;:()]*$/.test(line))
    .join('\n');
}

/** The text with no [[File:…]] or [[Image:…]] link, which can hold other links. */
function withoutFiles(text) {
  let out = text;
  for (;;) {
    const start = out.search(/\[\[(?:File|Image):/i);
    if (start < 0) return out;
    let depth = 0;
    let i = start;
    for (; i < out.length - 1; i++) {
      if (out[i] === '[' && out[i + 1] === '[') {
        depth++;
        i++;
      } else if (out[i] === ']' && out[i + 1] === ']') {
        depth--;
        i++;
        if (depth === 0) break;
      }
    }
    out = out.slice(0, start) + out.slice(i + 1);
  }
}

/** The Chinese entry of a page, as wikitext, or null. */
function chineseEntryOf(wikitext) {
  const chinese = /^==Chinese==\s*$/m.exec(wikitext);
  if (!chinese) return null;
  const rest = wikitext.slice(chinese.index + chinese[0].length);
  const end = /^==[^=]/m.exec(rest);
  return end ? rest.slice(0, end.index) : rest;
}

/**
 * The "Glyph origin" section of the Chinese entry of a page, as wikitext, or
 * null. A page that tells two or more glyphs of one character (将) has a
 * "Glyph 1" section in its place: the first glyph is the common one.
 */
function glyphSectionOf(wikitext) {
  const body = chineseEntryOf(wikitext);
  if (body === null) return null;
  const head =
    /^(={3,})\s*Glyph origin\s*\1\s*$/m.exec(body) ?? /^(={3,})\s*Glyph 1\s*\1\s*$/m.exec(body);
  if (!head) return null;
  const after = body.slice(head.index + head[0].length);
  const next = new RegExp(`^={3,${head[1].length}}[^=]`, 'm').exec(after);
  return (next ? after.slice(0, next.index) : after).trim();
}

/**
 * The target of each {{zh-see}} template of the Chinese entry of a page (变 →
 * 變). kaikki.org can drop such a redirect when it sits under a heading
 * ("Etymology 1" of 仅), so the build reads it from the page too.
 */
function redirectsOf(wikitext) {
  const body = chineseEntryOf(wikitext);
  if (body === null) return [];
  const out = templatesOf(body)
    .filter((t) => t.name.toLowerCase() === 'zh-see' && t.positional[0])
    .map((t) => t.positional[0]);
  return [...new Set(out)];
}

/** The type codes and the plain text of a Glyph origin section. */
function glyphOriginOf(section) {
  const liushu = new Set();
  let loan = false;
  for (const t of templatesOf(section)) {
    const name = t.name.toLowerCase();
    if (name === 'han compound' && t.named.ls) liushu.add(t.named.ls);
    if (name === 'liushu' && t.positional[0]) liushu.add(t.positional[0]);
    if (name === 'han phonetically borrowed') loan = true;
  }
  if (liushu.has('j')) loan = true;
  return { liushu: [...liushu], loan, text: plainText(section) };
}

async function pagesOf(titles) {
  const url = new URL(API);
  const params = {
    action: 'query',
    prop: 'revisions',
    rvprop: 'content',
    rvslots: 'main',
    titles: titles.join('|'),
    format: 'json',
    formatversion: '2',
    maxlag: '5',
  };
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  for (let attempt = 0; attempt < 5; attempt++) {
    // A dropped or stalled connection is retried like a failed response.
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(60000),
    }).catch(() => null);
    const body = res ? await res.text().catch(() => '') : '';
    if (res?.ok && body.startsWith('{')) {
      const json = JSON.parse(body);
      if (!json.error) {
        const out = {};
        for (const page of json.query.pages) {
          out[page.title] = page.missing ? null : page.revisions?.[0]?.slots?.main?.content ?? null;
        }
        return out;
      }
    }
    // Wiktionary tells a client over its rate limit how long to wait (429).
    const wait = Number(res?.headers.get('retry-after')) || 10 * (attempt + 1);
    await new Promise((r) => setTimeout(r, (wait + 1) * 1000));
  }
  throw new Error(`Wiktionary failed 5 times for ${titles.join('')}`);
}

async function main() {
  const file = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  const glyphs = file.glyphs;
  const at = process.argv.indexOf('--chars');
  const only = at > 0 ? new Set(Array.from(process.argv[at + 1] ?? '')) : null;
  const todo = Object.keys(glyphs).filter((c) => {
    if (only && !only.has(c)) return false;
    const g = glyphs[c];
    if (!g) return true;
    // An entry with a redirect is read too: a page that redirects its word
    // can still give the origin of its glyph (虫 → 蟲, 囗 → 國, 从 → 從).
    return !g.liushu?.length && !g.section && !/^Simplified/.test(g.text ?? '');
  });
  console.log(`${todo.length} characters to read`);
  let found = 0;
  for (let i = 0; i < todo.length; i += 50) {
    const batch = todo.slice(i, i + 50);
    const pages = await pagesOf(batch);
    for (const c of batch) {
      const seen = pages[c] ? redirectsOf(pages[c]).filter((r) => r !== c) : [];
      if (seen.length) {
        const old = glyphs[c] ?? { liushu: [], loan: false, text: '' };
        glyphs[c] = { ...old, redirects: [...new Set([...(old.redirects ?? []), ...seen])] };
      }
      const section = pages[c] ? glyphSectionOf(pages[c]) : null;
      if (!section) continue;
      const origin = glyphOriginOf(section);
      if (!origin.text && !origin.liushu.length) continue;
      const old = glyphs[c] ?? { liushu: [], loan: false, text: '' };
      glyphs[c] = {
        ...old,
        liushu: origin.liushu,
        loan: old.loan || origin.loan,
        // The old text can repeat the section (㐆): keep one copy.
        text: [origin.text, old.text && !origin.text.includes(old.text) ? old.text : ''].filter(Boolean).join('\n'),
        section: true,
      };
      found++;
    }
    console.log(`${Math.min(i + 50, todo.length)} read, ${found} with a Glyph origin section`);
    // Saved after each request, so that a failure loses no finished work.
    fs.writeFileSync(FILE, JSON.stringify({ ...file, sections: API }, null, 1) + '\n');
    await new Promise((r) => setTimeout(r, 3000));
  }
  // Also with nothing to read: fetch-glyph-origins.js drops `sections`.
  fs.writeFileSync(FILE, JSON.stringify({ ...file, sections: API }, null, 1) + '\n');
  console.log(`Done: ${found} entries took their Glyph origin section`);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

module.exports = { glyphSectionOf, glyphOriginOf, plainText, redirectsOf };
