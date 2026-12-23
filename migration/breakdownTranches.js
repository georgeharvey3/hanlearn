/**
 * The tranches of the breakdowns beyond HSK 3.0 (#685). After the HSK
 * characters, the build gives a breakdown to the next characters in the order
 * of SUBTLEX-CH character frequency, 500 at a time. A character joins the
 * build only when its tranche is finished: its origins are fetched, its
 * stories are written and its nodes are reviewed, so the final gate holds.
 *
 * Pure: the callers read the files.
 */

/** The number of ranked characters in one tranche. */
const TRANCHE_SIZE = 500;

/**
 * The characters of the SUBTLEX-CH character list, most frequent first, from
 * the text of source/subtlex-ch-chr.tsv: two lines of totals, a header, then
 * one row for each character.
 */
function subtlexRanking(text) {
  return text
    .split('\n')
    .slice(3)
    .map((line) => line.split('\t')[0])
    .filter((c) => [...(c ?? '')].length === 1);
}

/**
 * The next tranche: the next `size` characters of `ranking` (its heads) that
 * have stroke data, have a CC-CEDICT entry and are not `covered` (no
 * breakdown yet), with the traditional forms of each head (`cedictTrad`) that
 * have stroke data and are not covered. A form that a head already brought
 * does not count again. Gives `chars`, the heads and their forms, in rank
 * order. Empty when the ranking has no character left.
 */
function nextTranche({ ranking, strokeChars, cedictChars, cedictTrad = {}, covered, size = TRANCHE_SIZE }) {
  const heads = [];
  const chars = [];
  const taken = new Set();
  const open = (c) => strokeChars.has(c) && !covered.has(c) && !taken.has(c);
  for (const c of ranking) {
    if (heads.length >= size) break;
    if (!open(c) || !cedictChars.has(c)) continue;
    heads.push(c);
    for (const form of [c, ...(cedictTrad[c] ?? [])]) {
      if (!open(form)) continue;
      taken.add(form);
      chars.push(form);
    }
  }
  return { heads, chars };
}

/**
 * The build input of the tranches of tranches.json: `chars`, the characters
 * of the finished tranches, and `tradForms`, the pairs of a simplified head
 * and a traditional form of the same tranche (蔺: 藺), as breakdownInputs
 * gives them for the HSK words. With `open`, the unfinished tranche joins
 * too: the review tools read it, and build:dict never does.
 */
function trancheInputs(tranches, cedictTrad, { open = false } = {}) {
  const chars = [];
  const tradForms = {};
  for (const tranche of tranches) {
    if (!tranche.finished && !open) continue;
    const own = new Set(tranche.chars);
    chars.push(...own);
    for (const head of [...tranche.heads]) {
      for (const form of cedictTrad[head] ?? []) {
        if (form !== head && own.has(form)) (tradForms[head] ??= new Set()).add(form);
      }
    }
  }
  return { chars, tradForms };
}

module.exports = { TRANCHE_SIZE, subtlexRanking, nextTranche, trancheInputs };
