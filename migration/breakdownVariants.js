/**
 * The variant characters of the component breakdowns.
 *
 * A breakdown file exists only for the characters of the HSK words. A word
 * page can still show a variant form, such as 爲 for 為, and no source has
 * the strokes of most variants. CC-CEDICT names the standard form in the
 * gloss of the variant ("variant of 為|为[wei2]"). The app then shows the
 * breakdown and the strokes of the standard form, with a note.
 */

/** The character that a "variant of" gloss names, or null for a word. */
const variantTarget = (meaning) => {
  const match = /\bvariant of ([^\s|[/,;]+)/u.exec(meaning);
  if (!match) return null;
  const chars = [...match[1]];
  return chars.length === 1 ? chars[0] : null;
};

/**
 * The standard form of each single-character variant that has no breakdown,
 * when its gloss names a standard form that has one. `entries` are the raw
 * CC-CEDICT entries ({ trad, simp, meaning }), before the clean of the
 * meanings, which takes the "variant of" glosses away. The first entry wins.
 */
function variantsOf(entries, hasBreakdown) {
  const variants = {};
  for (const entry of entries) {
    const target = variantTarget(entry.meaning);
    if (!target || !hasBreakdown(target)) continue;
    for (const form of new Set([entry.trad, entry.simp])) {
      if ([...form].length !== 1 || form === target || hasBreakdown(form)) continue;
      if (!(form in variants)) variants[form] = target;
    }
  }
  return variants;
}

module.exports = { variantsOf };
