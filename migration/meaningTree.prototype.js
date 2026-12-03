#!/usr/bin/env node
/**
 * PROTOTYPE, throw away (#610). The meaning tree: a tree of character origins.
 *
 * Question: does "true origins only" give a useful breakdown on the real HSK
 * characters? A part splits only when its own character origin names its
 * parts; every other part is an atom. Wiktionary decides the type over Make
 * Me a Hanzi. A simplified form takes the origin of its traditional form.
 *
 * The pure module is `meaningTreeOf` and its helpers: no file access. The CLI
 * at the bottom reads the real sources, builds every HSK character, and writes
 * migration/meaning-tree.prototype.html, one file to open in a browser.
 *
 * Usage: node migration/meaningTree.prototype.js
 */

// ---------------------------------------------------------------------------
// The pure module
// ---------------------------------------------------------------------------

/** The forms of one part (a copy of SAME_PART and ORIGIN_FORMS in componentBreakdown.js). */
const FORM_GROUPS = [
  '人亻𠆢⺅', '水氵氺⺡⺢', '手扌龵⺘', '心忄㣺⺗', '言讠訁⻈', '金钅釒', '食饣飠𩙿', '糸纟糹',
  '艸艹⺾⺿⻀', '辵辶⻌⻍⻎', '刀刂リ⺉', '犬犭⺨', '示礻⺬⺭', '衣衤⻂', '火灬⺣', '攴攵', '网罒',
  '爪爫⺤', '爿丬', '足𧾷⻊', '川巛', '襾覀', '牛牜', '王𤣩', '竹⺮𥫗', '羊𦍌⺶⺷', '長镸', '卩㔾𰆊',
  '歹歺', '月⺼', '雨⻗', '阝⻏⻖', '冂⺆', '小⺌⺍', '卜⺊', '彐⺕𫜹', '贝⻉', '车⻋', '长⻓',
  '门⻔', '页⻚', '风⻛', '飞⻜', '马⻢', '鱼⻥', '鸟⻦', '齐⻬', '齿⻮', '龙⻰', '龟⻳', '二𠄠',
  '木朩', '乂㐅', '玉王', '户戶', '厂𠂆', '亏亐', '止龰', '亼亽', '日曰', '邑阝', '阜阝',
  // The abbreviated top of 尚 as a sound part (堂 常 掌 賞 當 党). A prototype
  // group only: SAME_PART in componentBreakdown.js does not hold it.
  '尚龸',
];
const FORM = new Map();
for (const g of FORM_GROUPS) for (const f of g) if (!FORM.has(f)) FORM.set(f, [...g][0]);
const formOf = (c) => (c ? FORM.get(c.normalize('NFKC')) ?? c.normalize('NFKC') : null);

const HAN = /\p{Script=Han}/u;
/** PROTOTYPE switch: look for an origin part inside named parts too. */
const DEEP = true;
const firstHan = (s) => [...s].find((c) => HAN.test(c)) ?? null;

const KIND_OF_CODE = { p: 'picture', i: 'indicative', ic: 'compound', psc: 'compound', j: 'loan' };
const HEDGE = /\b(possibly|perhaps|probably|unclear|uncertain|disputed|unknown)\b/i;

/**
 * The origin of one character from the sources, before any stroke match.
 * Gives { kind, source, parts: [{ c, role }], story?, simplifiedFrom?, replaced? }.
 * kind: compound | picture | indicative | loan | contested | unknown.
 */
function originOf(char, src, seen = new Set()) {
  if (seen.has(char)) return { kind: 'unknown', source: null, parts: [] };
  seen.add(char);
  // Our own overrides (origins.json) correct Make Me a Hanzi, so they apply
  // only where Wiktionary has no type tag: a tagged reading is better (務:
  // phonetic 敄 + semantic 力, where the override names 矛 inside 敄).
  if (hasOverride(char, src))
    return overrideOrigin(char, src.origins[char]);
  const g = src.glyphs[char];
  const mm = src.mmah.get(char);
  const loan = src.loans[char];

  // A side form (亻 氵 灬) takes the origin of its full form.
  const full = formOf(char);
  if (full !== char && !g?.liushu?.length) {
    const base = originOf(full, src, seen);
    return { ...base, story: base.story ? `Side form of ${full}. ${base.story}` : `Side form of ${full}`, sideOf: full };
  }

  // A simplified form takes the origin of its traditional form.
  const simp = g && parseSimplified(g);
  const redirect = g && g.liushu?.length === 0 && !g.text ? g.redirects?.[0] : undefined;
  const trad = simp?.from ?? redirect ?? src.loanTrad[char];
  // A variant takes the origin of the form it varies (强 of 強), with the
  // usual rules: a named part that is not drawn makes it an atom.
  const variant = !g?.liushu?.length && /^(?:An? )?(?:\w+ )?variant (?:form )?of (\S)/iu.exec(g?.text ?? '')?.[1];
  if (!trad && variant && variant !== char) {
    const base = originOf(variant, src, seen);
    return { ...base, variantOf: variant, source: base.source ? `${base.source} via ${variant}` : `via ${variant}` };
  }
  let tradBase = trad && trad !== char ? originOf(trad, src, new Set(seen)) : null;
  const told = simp && g.liushu?.length ? afterSimplified(g.text) : '';
  if (tradBase && tradBase.kind === 'unknown' && !tradBase.story && told) {
    // We have no entry for the traditional form (爲 of 為, 𤐫 of 票), but this
    // entry tells its origin after the "Simplified from" sentence. That text
    // is the origin of the traditional form, so the simplification map applies.
    const glyphs = { ...src.glyphs, [trad]: { liushu: g.liushu, loan: false, text: told } };
    tradBase = originOf(trad, { ...src, glyphs }, new Set(seen));
  }
  if (tradBase) {
    const base = tradBase;
    const replaced = simp?.replaced ?? {};
    const simplify = (list) => list.map((p) => {
      const to = replaced[p.c];
      if (to === undefined) return { ...p, alt: src.simpOf[p.c] };
      if (to === '' || to === null) return { ...p, dropped: true };
      // A part simplified as a part keeps its role (見 → 见, 巠 → 𢀖): the new
      // form is the simplified character of the old one, or reads the same.
      // A part replaced by an unrelated mark loses it (奚 → 又 in 鸡).
      const sameReading = src
        .pinyinOf(to)
        .some((a) => src.pinyinOf(p.c).some((b) => stripTone(a) === stripTone(b)));
      if (src.simpOf[p.c] === to || formOf(to) === formOf(p.c) || sameReading) return { ...p, c: to, was: p.c };
      return { c: to, role: 'empty', replaces: p.c };
    }).filter((p) => !p.dropped);
    return {
      ...base,
      parts: simplify(base.parts),
      altParts: base.altParts?.map(simplify),
      simplifiedFrom: trad,
      story: base.story,
      source: base.source ? `${base.source} via ${trad}` : `via ${trad}`,
    };
  }

  // Wiktionary says that nobody knows the origin (是: "Unclear. Possibly …").
  // The guess after it is no story.
  if (g && !g.liushu?.length && /^(unclear|uncertain|unknown|origin unknown|obscure)\b/i.test(g.text ?? ''))
    return { kind: 'unclear', source: 'wiktionary', parts: [], story: loan };

  // An entry with no type tag can still give the parts in its text: 漢 is
  // "semantic 水 + phonetic 熯". That is a meaning-and-sound origin.
  if (g && !g.liushu?.length && g.text) {
    const line = g.text.split('\n')[0];
    const parts = /\bsemantic\b/.test(line) && /\bphonetic\b/.test(line) ? parseCompound(line, true) : [];
    if (parts.some((p) => p.role === 'meaning') && parts.some((p) => p.role === 'sound') && !HEDGE.test(line.split(':')[0]))
      return { kind: 'compound', source: 'wiktionary', parts, story: loan };
    // A line that starts with its parts and no type tag is a compound of
    // meanings (企: "人 (“person”) + 止 (“foot”) – a person standing on
    // tiptoes"). A line that names a sound or a rebus is no such compound.
    if (/^\p{Script=Han}[^.]*?\+\s*\p{Script=Han}/u.test(line) && !/semantic|phonetic|rebus|borrow/i.test(line)) {
      const body = line.replace(/\([^)]*\)/g, ' ').split(/[.–—;:]/)[0];
      const named = body.split('+').map(firstHan).filter(Boolean);
      if (named.length > 1 && !HEDGE.test(line))
        return {
          kind: 'compound',
          source: 'wiktionary',
          parts: named.map((c) => ({ c, role: 'meaning' })),
          story: loan ?? storyOf(char, src, undefined, g),
        };
    }
  }

  if (g && g.liushu?.length) {
    const kinds = new Set(g.liushu.map((x) => KIND_OF_CODE[x]).filter((k) => k && k !== 'loan'));
    const line = g.text.split('\n')[0];
    const code = g.liushu.find((x) => KIND_OF_CODE[x] && x !== 'j');
    const story = loan ?? storyOf(char, src, code, g);
    if (kinds.size > 1 || (kinds.size === 1 && HEDGE.test(line.split(':')[0])))
      return { kind: 'contested', source: 'wiktionary', parts: [], story, note: line };
    if (kinds.size === 0) return { kind: 'loan', source: 'wiktionary', parts: [], story };
    const kind = [...kinds][0];
    if (kind !== 'compound') return { kind, source: 'wiktionary', parts: [], story };
    // An entry can give one reading per line (埋: "Originally written 薶, …:
    // 艸 + 貍", then "Later changed to 埋, …: 土 + 里"). The tree takes the
    // first reading whose parts are drawn.
    const readings = g.text
      .split('\n')
      .slice(0, 4)
      .map((l) => parseCompound(l, g.liushu.includes('psc')))
      .filter((r) => r.length > 1);
    if (readings.length === 0) return { kind: 'contested', source: 'wiktionary', parts: [], story, note: line };
    return { kind, source: 'wiktionary', parts: readings[0], altParts: readings.slice(1), story };
  }

  // Wiktionary is silent: Make Me a Hanzi.
  const e = mm?.etymology;
  if (!e) return { kind: loan ? 'loan' : 'unknown', source: null, parts: [], story: loan };
  if (e.type === 'pictographic') return { kind: 'picture', source: 'mmah', parts: [], story: e.hint };
  if (e.type === 'pictophonetic') {
    const parts = [];
    if (e.semantic) parts.push({ c: e.semantic, role: 'meaning' });
    if (e.phonetic) parts.push({ c: e.phonetic, role: 'sound' });
    return { kind: 'compound', source: 'mmah', parts };
  }
  // A story of Make Me a Hanzi alone is no evidence for a split: many are
  // folk stories (乏: "a foot running into a wall 丿"; 冬: "a man walking on
  // ice"). The character is an atom with no story, until Wiktionary or our own
  // stories file gives one.
  return { kind: 'unknown', source: e.type === 'ideographic' ? 'mmah' : null, parts: [], story: loan };
}

/**
 * The origin that an entry of origins.json gives. It has the shape of a Make
 * Me a Hanzi etymology, or is null for no origin. A meaning-and-sound entry
 * names its parts; its hint is a gloss of the meaning part, not a story. An
 * ideographic entry names its parts in its story, each a meaning part.
 */
const hasOverride = (char, src) =>
  !!src.origins && Object.prototype.hasOwnProperty.call(src.origins, char) && !src.glyphs[char]?.liushu?.length;

function overrideOrigin(char, o) {
  if (!o) return { kind: 'unknown', source: 'ours', parts: [] };
  if (o.type === 'pictographic') return { kind: 'picture', source: 'ours', parts: [], story: o.hint };
  if (o.type === 'pictophonetic') {
    const parts = [];
    if (o.semantic) parts.push({ c: o.semantic, role: 'meaning' });
    if (o.phonetic) parts.push({ c: o.phonetic, role: 'sound' });
    return { kind: 'compound', source: 'ours', parts };
  }
  const named = [...new Set(Array.from(o.hint ?? '').filter((c) => c !== char && HAN.test(c)))];
  if (named.length === 0) return { kind: 'unknown', source: 'ours', parts: [], story: o.hint };
  return { kind: 'compound', source: 'ours', parts: named.map((c) => ({ c, role: 'meaning' })), story: o.hint };
}

/**
 * The text of an entry after its "Simplified from" sentence: the rest of its
 * first line ("Simplified from 𩠐 (巛 → 丷). Originally pictogram …"), or else
 * its next line (為: "Simplified from 爲." then the origin of 爲).
 */
function afterSimplified(text) {
  const [first, ...rest] = text.split('\n');
  const after = first.replace(/^Simplified (?:from|form of)[^.]*\.\s*/u, '');
  if (after !== first && after.trim()) return [after, ...rest].join('\n').trim();
  return after === first ? '' : rest.join('\n').trim();
}

/** "Simplified from 鷄 (奚 → 又 and 鳥 → 鸟)" */
function parseSimplified(g) {
  const m = /^Simplified (?:from|form of) (\S)(?:\s*\(([^)]*)\))?/u.exec(g.text ?? '');
  if (!m) return null;
  const replaced = {};
  for (const r of (m[2] ?? '').matchAll(/(\S+)\s*→\s*(\S+)/g)) {
    const a = firstHan(r[1]);
    const b = firstHan(r[2]);
    if (a) replaced[a] = b ?? '';
  }
  return { from: m[1], replaced };
}

/** The named parts of the first line of a Wiktionary glyph origin. */
function parseCompound(line, psc) {
  const body = line.slice(line.indexOf(':') + 1).replace(/\([^)]*\)/g, ' ').split(/[.–—;]/)[0];
  const parts = [];
  if (psc) {
    for (const m of body.matchAll(/(semantic|phonetic)\s+(\S+)/g)) {
      const c = firstHan(m[2]);
      if (c) parts.push({ c, role: m[1] === 'semantic' ? 'meaning' : 'sound' });
    }
    return parts;
  }
  for (const piece of body.split('+')) {
    // "大 or 文": either form names the part.
    const names = piece.split(/\bor\b/).map(firstHan).filter(Boolean);
    if (names.length) parts.push({ c: names[0], alts: names.slice(1), role: 'meaning' });
  }
  return parts.length > 1 ? parts : [];
}

/**
 * The story of a character, from its Wiktionary type code: Make Me a Hanzi when
 * its type agrees, else Wiktionary (to be rewritten). A meaning-and-sound
 * compound has no story: its roles say it all.
 */
function storyOf(char, src, code, glyph = src.glyphs[char]) {
  // Wiktionary set the kind, so Wiktionary tells the story: a Make Me a Hanzi
  // story of the same type can name other parts (音: "a tongue 立 … mouth 日"
  // for a sign that Wiktionary reads as 言 with one stroke more).
  if (code === 'psc') return undefined;
  const g = glyph;
  if (!g?.text) return undefined;
  const line = g.text.split('\n')[0].replace(/\((?:OC|MC)[^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  // A lead-in line ("Two different theories:") is no story.
  if (line.endsWith(':')) return undefined;
  return `⟨wikt⟩ ${firstSentences(withoutTypeLabel(line), 160)}`;
}

/**
 * A story with no type label at its start: the chip shows the type.
 * "Ideogram (指事) – based on 言" gives "Based on 言"; "Pictogram (象形) of a
 * tree" gives "Pictogram of a tree", because the label is part of the sentence.
 */
function withoutTypeLabel(line) {
  const m = /^([A-Za-z -]*?(?:pictogram|ideogram|compound))\s*\((?=[^)]*\p{Script=Han})[^)]*\)\s*/iu.exec(line);
  if (!m) return line;
  const rest = line.slice(m[0].length);
  const after = /^[:–—―-]\s*/u.exec(rest);
  if (!after) return `${m[1]} ${rest}`;
  const story = rest.slice(after[0].length);
  return story.charAt(0).toUpperCase() + story.slice(1);
}

/**
 * The whole sentences at the start of `line` that fit in `max` characters,
 * and at least the first one: a cut in a sentence reads as a broken story.
 */
function firstSentences(line, max) {
  // A full stop after one letter ("i.e.", "e.g.") ends no sentence.
  const sentences = line.match(/(?:[^.。]|(?<=\b\p{L})\.(?!\s+\p{Lu}))+(?:[.。]+(?=\s|$)|$)\s*/gu) ?? [line];
  let out = sentences[0];
  for (const next of sentences.slice(1)) {
    if ((out + next).trim().length > max) break;
    out += next;
  }
  return out.trim();
}

const stripTone = (p) => p.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const INITIALS = ['zh', 'ch', 'sh', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'r', 'z', 'c', 's', 'y', 'w'];
const split = (p) => {
  const s = stripTone(p);
  const i = INITIALS.find((x) => s.startsWith(x)) ?? '';
  return [i, s.slice(i.length)];
};
/** A sound part that shares neither its initial nor its final with the character. */
function soundFar(charPinyins, partPinyins) {
  if (!charPinyins.length || !partPinyins.length) return false;
  return !charPinyins.some((a) =>
    partPinyins.some((b) => {
      const [ia, fa] = split(a);
      const [ib, fb] = split(b);
      return ia === ib || fa === fb;
    }),
  );
}

/**
 * The node under `node` whose part is `c`, among strokes not yet taken. The
 * search looks at the parts of `node`, and goes down only through groups with
 * no name: a shape inside another named part (大 inside 矢 inside 疑) is a
 * coincidence, not the part. A single stroke matches only a part of one stroke.
 */
function findPart(node, c, taken, strokes, share = false) {
  const want = formOf(c);
  const queue = [...(node.p ?? [])];
  while (queue.length) {
    const n = queue.shift();
    // With `share`, the part may reuse one stroke of a part found before it:
    // the parts of a character can overlap (戈 and 立 share a line in 戠).
    const shared = n.s.filter((s) => taken.has(s)).length;
    const free = share ? shared <= 1 && shared < n.s.length : shared === 0;
    if (n.c && formOf(n.c) === want && free && (n.s.length > 1 || strokes === 1)) return n;
    if (n.p && (n.c === null || DEEP)) queue.push(...n.p);
  }
  return null;
}

/**
 * The main direction of a stroke, in degrees: from its start to the point at
 * 80% of its length, so an end hook does not count.
 */
function strokeDirection(flat) {
  const p = [];
  for (let i = 0; i < flat.length; i += 2) p.push([flat[i], flat[i + 1]]);
  const d = [0];
  for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const t = d[d.length - 1] * 0.8;
  let i = 1;
  while (i < d.length - 1 && d[i] < t) i++;
  const f = (t - d[i - 1]) / (d[i] - d[i - 1] || 1);
  const end = [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f];
  return (Math.atan2(end[1] - p[0][1], end[0] - p[0][0]) * 180) / Math.PI;
}

/**
 * Marks each part that its parent draws with other strokes than the
 * character alone: 才 in 在 is 一 丿 丨, not 一 亅 丿. A squashed part keeps
 * its stroke directions (禾 in 和), so a part is changed when two strokes turn
 * by more than 25 degrees, or one by more than 60.
 */
function markChanged(node, top, medians) {
  for (const p of node.parts ?? []) {
    if (p.c && p.role !== 'shape' && medians[top] && medians[p.c]?.length === p.s.length) {
      const turns = p.s.map((s, k) => {
        const x = Math.abs(strokeDirection(medians[top][s]) - strokeDirection(medians[p.c][k])) % 360;
        return x > 180 ? 360 - x : x;
      });
      if (turns.filter((x) => x > 25).length >= 2 || turns.some((x) => x > 60)) p.changed = true;
    }
    markChanged(p, top, medians);
  }
}

/** The node under `node` whose strokes are exactly `strokes`, nearest the top. */
function nodeWithStrokes(node, strokes) {
  const want = [...strokes].sort((a, b) => a - b).join();
  const queue = [...(node.p ?? [])];
  while (queue.length) {
    const n = queue.shift();
    if ([...n.s].sort((a, b) => a - b).join() === want) return n;
    if (n.p) queue.push(...n.p);
  }
  return null;
}

/**
 * The meaning tree of `char`, drawn by the stroke index node `index`
 * ({ c, s, l, y, p } from a breakdown file). Gives a node
 * { c, s, l, y, role, kind, story, source, parts?, gaps[] }.
 */
function meaningTreeOf(char, index, src, role = null, path = []) {
  const origin = originOf(char, src);
  const node = {
    c: char,
    s: index.s,
    l: index.l,
    y: index.y,
    role,
    kind: origin.kind,
    story: origin.story,
    source: origin.source,
    note: origin.note,
    simplifiedFrom: origin.simplifiedFrom,
    // The origin has a sound part, even when a simplification took it away (汉).
    phonetic: (origin.parts ?? []).some((p) => p.role === 'sound') || undefined,
    gaps: [],
  };
  if (path.includes(char)) return node;
  if (origin.kind === 'picture') {
    const parts = pictureParts(char, index, src);
    if (parts) {
      node.parts = parts.map((found) => meaningTreeOf(found.c, found, src, 'meaning', [...path, char]));
      return node;
    }
  }
  if (origin.kind !== 'compound') return withShapes(node, index, src, [...path, char]);

  // A part can be drawn as a variant form of it (閒 as 間 in 簡), or as the
  // simplified form of that variant (间 in 简).
  const namesOf = (p) =>
    [p.c, ...(p.alts ?? []), p.alt, ...(src.variantForms?.[p.c] ?? []).flatMap((v) => [v, src.simpOf[v]])].filter(
      Boolean,
    );
  /** The drawn part of each part of a reading, the strokes they take, and the parts not drawn. */
  const match = (list) => {
    const taken = new Set();
    const hits = [];
    const missing = [];
    for (const p of list) {
      let found = null;
      for (const name of namesOf(p)) {
        found = findPart(index, name, taken, src.strokeCount(name));
        if (found) break;
      }
      // Only when no part is found free: a free part is the better reading.
      for (const name of found ? [] : namesOf(p)) {
        found = findPart(index, name, taken, src.strokeCount(name), true);
        if (found) break;
      }
      if (!found) {
        if (p.role !== 'empty') missing.push(p);
        continue;
      }
      found.s.forEach((s) => taken.add(s));
      hits.push([p, found]);
    }
    return { list, taken, hits, missing };
  };
  // The first reading whose parts are all drawn, or else the first reading.
  const tries = [origin.parts, ...(origin.altParts ?? [])].map(match);
  const { list: reading, taken, hits, missing } = tries.find((t) => t.missing.length === 0) ?? tries[0];
  const parts = [];
  for (const [p, found] of hits) {
    if (p.role === 'empty') {
      parts.push({ c: found.c, s: found.s, l: found.l, y: found.y, role: 'empty', kind: 'empty', replaces: p.replaces, gaps: [] });
      continue;
    }
    const child = meaningTreeOf(found.c, found, src, p.role, [...path, char]);
    if (p.c !== found.c) child.named = p.c;
    if (p.role === 'sound') {
      const cp = src.pinyinOf(char);
      const pp = found.y ? [found.y] : src.pinyinOf(found.c);
      if (soundFar(cp, pp)) node.gaps.push({ type: 'sound far', part: found.c, detail: `${cp.join('/')} vs ${pp.join('/')}` });
    }
    parts.push(child);
  }
  let rest = index.s.filter((s) => !taken.has(s));
  // A part found by its short form (龸 for 尚 in 常) whose strokes and the
  // strokes left make exactly the strokes of the part: the part is drawn in
  // two pieces (龸 and 口), and the strokes left are its own.
  if (rest.length && missing.length === 0) {
    const i = parts.findIndex(
      (c) => c.named && c.role !== 'empty' && src.strokeCount(c.named) === c.s.length + rest.length,
    );
    if (i >= 0) {
      const short = parts[i];
      const piece = nodeWithStrokes(index, rest) ?? { c: null, s: rest, l: null };
      const whole = {
        c: short.named,
        s: [...short.s, ...rest].sort((a, b) => a - b),
        l: src.labelOf?.(short.named) ?? null,
        y: src.pinyinOf(short.named)[0],
        p: [{ c: short.c, s: short.s, l: short.l, y: short.y }, piece],
      };
      parts[i] = meaningTreeOf(short.named, whole, src, short.role, [...path, char]);
      rest.forEach((s) => taken.add(s));
      rest = [];
    }
  }
  // One named part is missing, and one drawn part holds exactly the strokes
  // that are left: that part is the missing one in its modern form (巳 drawn
  // as 己 in 改, 卩 as 儿 in 見, 惪 as 𢛳 in 德). Two or more missing parts
  // prove nothing about which drawn part is which (疑), so they stay missing.
  if (missing.length === 1 && parts.length > 0) {
    const drawn = nodeWithStrokes(index, rest);
    if (drawn && drawn.s.length > 1) {
      const [p] = missing;
      // In a simplified form, a drawn part that neither reads as the missing
      // part nor is its simplified character is a mark that replaced it (品 → 㐅
      // in 区): an empty part.
      const reads = (a, b) =>
        src.pinyinOf(a).some((x) => src.pinyinOf(b).some((y) => stripTone(x) === stripTone(y)));
      if (origin.simplifiedFrom && !(drawn.c && (src.simpOf[p.c] === drawn.c || reads(drawn.c, p.c)))) {
        parts.push({ c: drawn.c, s: drawn.s, l: drawn.l, y: drawn.y, role: 'empty', kind: 'empty', replaces: p.c, gaps: [] });
        drawn.s.forEach((s) => taken.add(s));
        missing.length = 0;
        rest = [];
      }
    }
    if (missing.length === 1 && drawn) {
      const [p] = missing;
      const child = drawn.c
        ? meaningTreeOf(drawn.c, drawn, src, p.role, [...path, char])
        : { c: null, s: drawn.s, l: null, role: p.role, kind: 'unknown', gaps: [] };
      child.writtenFor = p.c;
      // A sound part gives the sound of the part it is written for: 𠃌 in 成
      // has no reading of its own, but gives the sound of 丁.
      if (p.role === 'sound') child.y = src.pinyinOf(p.c)[0] ?? child.y;
      parts.push(child);
      drawn.s.forEach((s) => taken.add(s));
      missing.length = 0;
      rest = [];
    }
  }
  // In a simplified form, a missing part of the traditional origin is the part
  // that the simplification took away (漢 → 汉): its strokes become an empty part.
  if ((missing.length && !origin.simplifiedFrom) || parts.length === 0) {
    // A named part of the origin is not in the drawn strokes: the origin
    // describes an older form (疑: "originally 大 + 夂 + 丨"), or the modern
    // form fused its parts (金, 辶). A split that shows only some parts would
    // show coincidences, so the part is an atom that keeps its story.
    node.gaps.push({ type: 'origin not in strokes', part: missing.map((p) => p.c).join(' '), detail: reading.map((p) => p.c).join(' + ') });
    node.kind = 'fused';
    node.fusedFrom = origin.kind;
    return withShapes(node, index, src, [...path, char]);
  }
  const named =parts.filter((p) => p.role !== 'empty').flatMap((p) => p.s).length;
  if (named === 0 || (rest.length > named && !origin.simplifiedFrom)) {
    // The origin names only a small share of the strokes (沿: only 氵). A
    // split that is mostly "Not explained" teaches nothing: an atom.
    node.gaps.push({ type: 'origin covers too little', part: '', detail: `${named}/${index.s.length} strokes` });
    node.kind = 'fused';
    node.fusedFrom = origin.kind;
    return withShapes(node, index, src, [...path, char]);
  }
  if (rest.length) {
    // In a simplified form, strokes that no part of the traditional origin
    // explains are the simplification: an empty part.
    const role = origin.simplifiedFrom ? 'empty' : 'unexplained';
    parts.push({ c: null, s: rest, role, kind: role, replaces: origin.simplifiedFrom ? `part of ${origin.simplifiedFrom}` : undefined, gaps: [] });
  }
  parts.sort((a, b) => a.s[0] - b.s[0]);
  node.parts = parts;
  return node;
}

/**
 * The drawn parts of a picture that its story names, or null. A picture whose
 * story says what each part became (要: "drawn as a woman (女)", "stylized as
 * 覀") splits into those parts. The named parts must hold every stroke, so a
 * character that the story only compares (栗 in 要) or a part that covers a
 * few strokes never splits a picture: 木 stays whole.
 */
function pictureParts(char, index, src) {
  // Wiktionary only: a Make Me a Hanzi story names the parts of the modern
  // form by their look (四: "a child 儿 in a room 囗"), so it fits by design.
  const text = src.glyphs[char]?.text?.split('\n')[0] ?? '';
  const named = [...new Set(Array.from(text).filter((c) => c !== char && /\p{Script=Han}/u.test(c)))];
  const taken = new Set();
  const parts = [];
  for (const c of named) {
    const found =
      findPart(index, c, taken, src.strokeCount(c)) ?? findPart(index, c, taken, src.strokeCount(c), true);
    if (!found || found.s.length < 2) continue;
    found.s.forEach((s) => taken.add(s));
    parts.push(found);
  }
  if (parts.length < 2 || taken.size !== index.s.length) return null;
  return parts.sort((a, b) => a.s[0] - b.s[0]);
}

/**
 * The kinds of atom that still show the parts that the eye sees: the origin
 * no longer fits the drawn form (fused), is disputed, or is missing. A
 * picture, a sign or a loan stays whole: splitting 木 gives only coincidences.
 */
const SHAPE_KINDS = new Set(['fused', 'contested', 'unknown', 'unclear']);

/**
 * The parts that a learner sees in `index`: its named parts, one level down.
 * A group with no name, or a named group with no label (𠤕 in 疑), opens into
 * its own parts, so 疑 shows 匕 矢 龴 疋.
 */
function shapePartsOf(index) {
  const out = [];
  for (const p of index.p ?? []) {
    if (p.p && (p.c === null || !p.l)) out.push(...shapePartsOf(p));
    else out.push(p);
  }
  return out;
}

/**
 * A `SHAPE_KINDS` atom gets its visible parts, each with the role "shape":
 * the part is there by its form, and the app claims nothing about its
 * meaning in this character. A part of 2 or more strokes takes its own
 * meaning tree; a single stroke is a leaf.
 */
function withShapes(node, index, src, path) {
  // One level of shapes only: a shape inside a shape is geometry, not a part
  // the learner reads (龴 into its 2 strokes).
  if (!SHAPE_KINDS.has(node.kind) || node.role === 'shape') return node;
  // A picture stays whole, even when its origin is disputed (東, 黑, 首):
  // any source that calls it a picture is enough.
  if (src.isPicture(node.c)) return node;
  const shapes = shapePartsOf(index);
  if (shapes.length < 2) return node;
  // A shape is worth a name only when it is a character a learner can meet
  // alone (匕 矢 疋). The pieces that only the sources name (𫢉 "gold top",
  // 龴 "corner top") are geometry. Shapes show only when real characters hold
  // more strokes than such pieces: 疑 shows 4 parts, 金 stays whole.
  // A rare character with its own reading and label counts too (𡭴 xì
  // "fissure" in 隙): it is a character, not a piece of geometry.
  const real = (p) => p.c && p.s.length > 1 && (src.standalone(p.c) || (HAN.test(p.c) && p.y && p.l));
  const realStrokes = shapes.filter(real).flatMap((p) => p.s).length;
  // At least two real characters: one character and a stroke or two is
  // geometry (彳 is not 丿 + 亻).
  if (shapes.filter(real).length < 2 || realStrokes * 2 <= index.s.length) return node;
  node.parts = shapes.map((p) =>
    real(p)
      ? meaningTreeOf(p.c, p, src, 'shape', path)
      : { c: p.c, s: p.s, l: null, role: 'shape', kind: 'stroke', gaps: [] },
  );
  return node;
}

// ---------------------------------------------------------------------------
// The build: real sources in, one meaning tree file for each breakdown file out
// ---------------------------------------------------------------------------

/**
 * Writes one meaning tree file to `appDir` for each breakdown file of
 * `DIR`, with ATTRIBUTION.txt and LICENSE.txt. build-dictionary.js calls it
 * after the breakdowns. Gives the trees, the stats and the gap rows.
 */
function writeMeaningTrees(DIR, appDir) {
  const fs = require('fs');
  const path = require('path');
  const SRC = path.join(__dirname, 'components', 'source');

  const glyphs = JSON.parse(fs.readFileSync(path.join(SRC, 'wiktionary-glyphs.json'), 'utf8')).glyphs;
  const mmah = new Map();
  for (const line of fs.readFileSync(path.join(SRC, 'dictionary.txt'), 'utf8').split('\n')) {
    if (!line.trim()) continue;
    const e = JSON.parse(line);
    mmah.set(e.character, e);
  }
  const loansFile = JSON.parse(fs.readFileSync(path.join(__dirname, 'components', 'loans.json'), 'utf8'));
  const medians = JSON.parse(fs.readFileSync(path.join(SRC, 'stroke-medians.json'), 'utf8')).medians;
  const origins = JSON.parse(fs.readFileSync(path.join(__dirname, 'components', 'origins.json'), 'utf8')).origins;

  const simpOf = {};
  for (const [c, g] of Object.entries(glyphs)) {
    if (!g) continue;
    const s = parseSimplified(g);
    if (s) simpOf[s.from] = c;
    for (const r of g.redirects ?? []) if (!simpOf[r]) simpOf[r] = c;
  }
  // The variant forms of each character, from the entries that say so (間:
  // "Variant form of 閒 …"). A variant entry with a type tag is a character of
  // its own, so only an entry with no tag counts.
  const variantForms = {};
  for (const [c, g] of Object.entries(glyphs)) {
    if (!g || g.liushu?.length) continue;
    const of = /^(?:An? )?(?:\w+ )?variant (?:form )?of (\S)/iu.exec(g.text ?? '')?.[1];
    if (of && of !== c) (variantForms[of] ??= []).push(c);
  }
  // The pinyin of the parts that only the breakdown files name (𢀖 jīng).
  const partPinyin = {};
  const partLabel = {};
  const collect = (ps) => {
    for (const p of ps ?? []) {
      if (p.c && p.y && !partPinyin[p.c]) partPinyin[p.c] = p.y;
      if (p.c && p.l && !partLabel[p.c]) partLabel[p.c] = p.l;
      collect(p.p);
    }
  };
  for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('.json'))) {
    collect(JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')).p);
  }
  const src = {
    glyphs,
    mmah,
    origins,
    loans: loansFile.loans,
    loanTrad: loansFile.simplified ?? {},
    simpOf,
    variantForms,
    pinyinOf: (c) => {
      const own = mmah.get(c)?.pinyin ?? [];
      return own.length ? own : partPinyin[c] ? [partPinyin[c]] : [];
    },
    strokeCount: (c) => medians[c]?.length ?? null,
    labelOf: (c) => partLabel[c] ?? mmah.get(c)?.definition?.split(/[;,]/)[0] ?? null,
    // A character that Wiktionary or Make Me a Hanzi calls a picture, in any of its types.
    isPicture: (c) =>
      c in origins && !glyphs[c]?.liushu?.length
        ? origins[c]?.type === 'pictographic'
        : (glyphs[c]?.liushu ?? []).includes('p') || mmah.get(c)?.etymology?.type === 'pictographic',
    // A character that stands alone: in the main CJK block, with a reading.
    standalone: (c) => /^[一-鿿]$/u.test(c) && (mmah.get(c)?.pinyin?.length ?? 0) > 0,
  };

  const files = fs.readdirSync(DIR).filter((f) => /^[0-9a-f]+\.json$/.test(f));
  const chars = {};
  const stats = { chars: 0, oldNodes: 0, newNodes: 0, topKind: {}, gaps: {}, unexplainedPieces: 0, sources: {} };
  const gapRows = [];
  const count = (n) => 1 + (n.p ?? n.parts ?? []).reduce((a, k) => a + count(k), 0);
  const slim = (n) => ({ c: n.c, s: n.s, l: n.l, ...(n.p ? { p: n.p.map(slim) } : {}) });
  for (const f of files) {
    const b = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
    const n = medians[b.c]?.length ?? 0;
    const top = { c: b.c, s: [...Array(n).keys()], l: mmah.get(b.c)?.definition?.split(/[;,]/)[0] ?? null, y: mmah.get(b.c)?.pinyin?.[0], p: b.p ?? [] };
    const tree = meaningTreeOf(b.c, top, src);
    stats.chars++;
    stats.oldNodes += count(top) - 1;
    stats.newNodes += count(tree) - 1;
    stats.topKind[tree.kind] = (stats.topKind[tree.kind] ?? 0) + 1;
    const srcKey = (tree.source ?? 'none').replace(/ via .*/, '') + (tree.simplifiedFrom ? ' (simplified)' : '');
    stats.sources[srcKey] = (stats.sources[srcKey] ?? 0) + 1;
    const walk = (x) => {
      if (x.kind === 'unexplained' && x.role === 'unexplained') stats.unexplainedPieces++;
      for (const g of x.gaps ?? []) {
        stats.gaps[g.type] = (stats.gaps[g.type] ?? 0) + 1;
        gapRows.push([b.c, x.c, g.type, g.part, g.detail ?? g.role ?? '']);
      }
      (x.parts ?? []).forEach(walk);
    };
    walk(tree);
    markChanged(tree, b.c, medians);
    chars[b.c] = { m: medians[b.c] ?? [], old: (b.p ?? []).map(slim), tree };
  }

  // The files that the app reads.
  fs.rmSync(appDir, { recursive: true, force: true });
  fs.mkdirSync(appDir, { recursive: true });
  for (const [c, { tree }] of Object.entries(chars)) {
    fs.writeFileSync(path.join(appDir, `${c.codePointAt(0).toString(16)}.json`), JSON.stringify(tree));
  }
  fs.writeFileSync(path.join(appDir, 'ATTRIBUTION.txt'), MEANING_TREE_ATTRIBUTION);
  fs.copyFileSync(path.join(SRC, 'CC-BY-SA-4.0.txt'), path.join(appDir, 'LICENSE.txt'));
  return { chars, stats, gapRows };
}

/** The text of ATTRIBUTION.txt of the meaning tree files. */
const MEANING_TREE_ATTRIBUTION = [
  'The meaning tree files in this directory hold the story of each character',
  'and of its parts, from the "Glyph origin" and "Etymology" sections of the',
  'English Wiktionary (https://en.wiktionary.org), by the Wiktionary',
  'contributors, through Wiktextract (https://kaikki.org) and the Wiktionary',
  'API. HanLearn shortened the text and removed its markup.',
  '',
  'The parts and their strokes come from the component breakdown files of',
  '/breakdowns/ (see ATTRIBUTION.txt there), from Make Me a Hanzi',
  '(https://github.com/skishore/makemeahanzi), and from',
  'migration/components/loans.json and origins.json of HanLearn.',
  '',
  'The Wiktionary text is available under the Creative Commons',
  'Attribution-ShareAlike 4.0 International License (LICENSE.txt,',
  'https://creativecommons.org/licenses/by-sa/4.0/).',
].join('\n') + '\n';

module.exports = { meaningTreeOf, originOf, parseCompound, parseSimplified, soundFar, writeMeaningTrees };

if (require.main === module) {
  const fs = require('fs');
  const path = require('path');
  const ROOT = path.join(__dirname, '..');
  const { chars, stats, gapRows } = writeMeaningTrees(
    path.join(ROOT, 'web-client', 'public', 'breakdowns'),
    path.join(ROOT, 'web-client', 'public', 'meaning-tree'),
  );
  // The review page of the maintainer: every tree beside its old breakdown.
  const data = JSON.stringify({ chars, stats, gaps: gapRows });
  const html = fs
    .readFileSync(path.join(__dirname, 'meaningTree.prototype.template.html'), 'utf8')
    .replace('/*DATA*/null', () => data);
  const out = path.join(__dirname, 'meaning-tree.prototype.html');
  fs.writeFileSync(out, html);
  console.log(stats);
  console.log(`wrote ${out} (${(html.length / 1e6).toFixed(1)} MB)`);
}
