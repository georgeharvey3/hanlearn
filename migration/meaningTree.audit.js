#!/usr/bin/env node
/**
 * Checks invariants over every meaning tree in web-client/public/breakdowns/
 * (#610, #613), so a wrong split shows as a count, not as a surprise on
 * screen. Run it after `npm run build:dict`.
 *
 * Usage: node migration/meaningTree.audit.js
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'web-client', 'public', 'breakdowns');
const SOURCE = path.join(__dirname, 'components', 'source');
const counts = JSON.parse(fs.readFileSync(path.join(SOURCE, 'stroke-counts.json'), 'utf8')).counts;
const strokesOf = (c) => counts[c] ?? null;
const glyphs = JSON.parse(fs.readFileSync(path.join(SOURCE, 'wiktionary-glyphs.json'), 'utf8')).glyphs;
const mmahType = new Map();
for (const line of fs.readFileSync(path.join(SOURCE, 'dictionary.txt'), 'utf8').split('\n')) {
  if (line.trim()) {
    const e = JSON.parse(line);
    mmahType.set(e.character, e.etymology?.type);
  }
}
const isPicture = (c) => (glyphs[c]?.liushu ?? []).includes('p') || mmahType.get(c) === 'pictographic';

const fails = {};
const fail = (rule, top, detail) => {
  (fails[rule] ??= []).push(`${top}: ${detail}`);
};

const files = fs.readdirSync(DIR).filter((f) => /^[0-9a-f]+\.json$/.test(f));
let splits = 0;
for (const f of files) {
  const file = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
  const top = file.c;
  const walk = (n) => {
    if (!n.p) return;
    splits++;
    // 1. Together the parts of a split hold every stroke.
    const all = n.p.flatMap((p) => p.s);
    const want = [...n.s].sort((a, b) => a - b).join();
    if ([...new Set(all)].sort((a, b) => a - b).join() !== want) fail('parts do not cover the strokes', top, n.c);
    const named = n.p.filter((p) => ['meaning', 'sound', 'shape'].includes(p.r));
    // 0. A picture never splits into shapes: a tree is a tree.
    if (n.c && isPicture(n.c) && n.p.every((p) => p.r === 'shape')) fail('picture split into shapes', top, n.c);
    // 2. A split has at least one named part.
    if (named.length === 0) fail('split with no named part', top, n.c);
    // 3. Not explained strokes never outnumber the named strokes.
    const loose = n.p.filter((p) => p.r === 'unexplained').flatMap((p) => p.s).length;
    const known = named.flatMap((p) => p.s).length;
    if (loose > known) fail('mostly not explained', top, `${n.c} ${loose}/${loose + known}`);
    for (const p of named) {
      // 4. A named part is never a single stroke, unless its character has one stroke.
      if (p.s.length === 1 && strokesOf(p.c) !== 1) fail('one stroke as a part', top, `${n.c} > ${p.c}`);
      // 5. A named part has the stroke count of its character (a side form or a variant can differ).
      const own = strokesOf(p.c);
      if (own !== null && own !== p.s.length) fail('stroke count differs', top, `${n.c} > ${p.c} ${p.s.length}/${own}`);
      walk(p);
    }
  };
  if (file.p) walk({ c: top, s: [...Array(strokesOf(top) ?? 0).keys()], p: file.p });
}

console.log(`${files.length} trees, ${splits} splits`);
for (const [rule, rows] of Object.entries(fails)) {
  console.log(`\n${rule}: ${rows.length}`);
  console.log('  ' + rows.slice(0, 80).join('\n  '));
}
if (!Object.keys(fails).length) console.log('all invariants hold');
