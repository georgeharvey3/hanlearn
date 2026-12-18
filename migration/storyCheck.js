/**
 * The pure rules of the check of the stories of meaning tree batches 7-9
 * (#698). It reads and writes no file: check-stories.js runs the build in
 * memory and gives it the splits, the stories and the Wiktionary lines.
 *
 * Two checks:
 *
 * - **Strokes.** The AnimCJK split and the Make Me a Hanzi split of one node
 *   disagree when a part of one crosses a part of the other (each holds
 *   strokes that the other does not), or when one part name has other strokes
 *   in each. A split that nests inside the other is no conflict. A wrong
 *   stroke under a right name passes the Wiktionary check, so this is the
 *   check of REVIEW.md rule 17 that reads no picture.
 * - **Meaning words.** A template story ("A body 尸 for the meaning; …")
 *   names a meaning word. The word must share a stem with the gloss of a
 *   semantic part in the Wiktionary line of the node. A line that glosses no
 *   semantic part gives the node too: its word came from somewhere else.
 *
 * See the section "The story check" of components/REVIEW.md.
 */

/** "Walking 辶 for the meaning": the word, then the part. The word holds no Han character. */
const TEMPLATE = /^([^\p{Script=Han}\u2E80-\u2FDF\u31C0-\u31EF]+?) (\S+?) for the meaning/u;

/** "semantic 彳 (“walk slowly”)": the part, then its glosses. */
const SEMANTIC = /semantic (\S+?)(?: \(([^)]*)\))?(?=[\s.,;+)]|$)/gu;

/** Words that carry no sense. */
const STOP = new Set(['a', 'an', 'the', 'of', 'to', 'and', 'or', 'in', 'on', 'for', 'with']);

/** A word with no plural or -ing ending: "walking" and "walk" give one stem. */
const stem = (word) => word.replace(/(?:ing|es|s)$/u, '');

const stemsOf = (text) =>
  new Set((text.toLowerCase().match(/[a-z]+/gu) ?? []).filter((w) => !STOP.has(w)).map(stem));

const ascending = (a, b) => a - b;

const label = (part) => `${part.c ?? '·'} [${[...part.s].sort(ascending).join(',')}]`;

/**
 * The conflicts of two splits of one node, each a list of `{ c, s }`: the
 * name of a part (null for none) and its strokes, in one stroke order. Gives
 * one line for each conflict.
 */
function splitConflicts(animcjk, mmah) {
  const conflicts = [];
  for (const a of animcjk) {
    for (const b of mmah) {
      const inB = new Set(b.s);
      const shared = a.s.filter((s) => inB.has(s)).length;
      if (shared > 0 && shared < a.s.length && shared < b.s.length) conflicts.push(`${label(a)} crosses ${label(b)}`);
    }
  }
  const same = (a, b) => [...a.s].sort(ascending).join() === [...b.s].sort(ascending).join();
  for (const a of animcjk) {
    if (!a.c) continue;
    const named = mmah.filter((b) => b.c === a.c);
    if (named.length && !named.some((b) => same(a, b))) {
      conflicts.push(`${label(a)} in AnimCJK is ${named.map(label).join(' or ')} in Make Me a Hanzi`);
    }
  }
  return conflicts;
}

/** The glosses of each semantic part of a Wiktionary line. */
function semanticGlosses(text) {
  return [...(text ?? '').matchAll(SEMANTIC)].map((m) => ({
    part: m[1],
    glosses: [...(m[2] ?? '').matchAll(/“([^”]*)”/gu)].map((g) => g[1]),
  }));
}

/**
 * The meaning word of a template story that no gloss of the Wiktionary line
 * holds: `{ kind, part, word, glosses }`. The kind is `gloss` when the line
 * glosses a semantic part and the word is not in it, and `no gloss` when the
 * line glosses no semantic part. Gives null for a word in a gloss, and for a
 * story outside the template.
 */
function meaningCheck(story, text) {
  const match = TEMPLATE.exec(story ?? '');
  if (!match) return null;
  const [, word, part] = match;
  // The gloss of the part that the story names, when the line names that
  // form. A line can name another form (水 for 氵), and then all glosses count.
  const semantic = semanticGlosses(text);
  const own = semantic.filter((s) => s.part === part);
  const glosses = (own.length ? own : semantic).flatMap((s) => s.glosses);
  if (!glosses.length) return { kind: 'no gloss', part, word, glosses };
  const wanted = stemsOf(word);
  const given = stemsOf(glosses.join(' '));
  if ([...wanted].some((w) => given.has(w))) return null;
  return { kind: 'gloss', part, word, glosses };
}

module.exports = { meaningCheck, semanticGlosses, splitConflicts };
