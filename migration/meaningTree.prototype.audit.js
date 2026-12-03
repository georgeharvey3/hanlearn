#!/usr/bin/env node
/**
 * PROTOTYPE, throw away (#610). Checks invariants over every meaning tree in
 * web-client/public/meaning-tree/, so a wrong split shows as a count, not as
 * a surprise on screen. Usage: node migration/meaningTree.prototype.audit.js
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'web-client', 'public', 'meaning-tree');
const medians = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'components', 'source', 'stroke-medians.json'), 'utf8'),
).medians;
const strokesOf = (c) => medians[c]?.length ?? null;
const glyphs = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'components', 'source', 'wiktionary-glyphs.json'), 'utf8'),
).glyphs;
const mmahType = new Map();
for (const line of fs.readFileSync(path.join(__dirname, 'components', 'source', 'dictionary.txt'), 'utf8').split('\n')) {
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

const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.json'));
let splits = 0;
for (const f of files) {
  const tree = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
  const top = tree.c;
  const walk = (n) => {
    if (!n.parts) return;
    splits++;
    // 1. The parts of a split share no stroke and together hold every stroke.
    const all = n.parts.flatMap((p) => p.s);
    if (new Set(all).size !== all.length) fail('parts share strokes', top, n.c);
    const want = [...n.s].sort((a, b) => a - b).join();
    if ([...all].sort((a, b) => a - b).join() !== want) fail('parts do not cover the strokes', top, n.c);
    const named = n.parts.filter((p) => ['meaning', 'sound', 'shape'].includes(p.role));
    // 0. A picture never splits into shapes: a tree is a tree.
    if (n.c && isPicture(n.c) && n.parts.every((p) => p.role === 'shape')) fail('picture split into shapes', top, n.c);
    // 2. A split has at least one named part.
    if (named.length === 0) fail('split with no named part', top, n.c);
    // 3. Not explained strokes never outnumber the named strokes.
    const loose = n.parts.filter((p) => p.role === 'unexplained').flatMap((p) => p.s).length;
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
  walk(tree);
}

console.log(`${files.length} trees, ${splits} splits`);
for (const [rule, rows] of Object.entries(fails)) {
  console.log(`\n${rule}: ${rows.length}`);
  console.log('  ' + rows.slice(0, 80).join('\n  '));
}
if (!Object.keys(fails).length) console.log('all invariants hold');
