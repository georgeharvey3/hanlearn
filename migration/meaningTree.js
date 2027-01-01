/**
 * The meaning tree: a tree of character origins (#610, #613). It reads and
 * writes no file: buildBreakdowns gives it the stroke index and the sources.
 *
 * A part splits only when its own character origin names its parts; every
 * other part is an atom. Wiktionary decides the type of an origin over Make
 * Me a Hanzi, and gives its parts. A simplified form takes the origin of its
 * traditional form.
 *
 * The files hold no Wiktionary prose. The story of a character comes from the
 * stories file (our own words) when it has one, else from Make Me a Hanzi when
 * its type agrees with Wiktionary. The stories file comes first, so that it
 * can correct a folk story of Make Me a Hanzi.
 *
 * The stroke index (the full tree of breakdownOf) only finds the strokes of
 * each part. The breakdown files do not hold it.
 */

/** The forms of one part (a copy of SAME_PART and ORIGIN_FORMS in componentBreakdown.js). */
const FORM_GROUPS = [
  '人亻𠆢⺅', '水氵氺⺡⺢', '手扌龵⺘', '心忄㣺⺗', '言讠訁⻈', '金钅釒', '食饣飠𩙿', '糸纟糹',
  '艸艹⺾⺿⻀', '辵辶⻌⻍⻎', '刀刂リ⺉', '犬犭⺨', '示礻⺬⺭', '衣衤⻂', '火灬⺣', '攴攵', '网罒',
  '爪爫⺤', '爿丬', '足𧾷⻊', '川巛', '襾覀', '牛牜', '王𤣩', '竹⺮𥫗', '羊𦍌⺶⺷', '長镸', '卩㔾𰆊',
  '歹歺', '月⺼', '雨⻗', '阝⻏⻖', '冂⺆', '小⺌⺍', '卜⺊', '彐⺕𫜹', '贝⻉', '车⻋', '长⻓',
  '门⻔', '页⻚', '风⻛', '飞⻜', '马⻢', '鱼⻥', '鸟⻦', '齐⻬', '齿⻮', '龙⻰', '龟⻳', '二𠄠',
  '木朩', '乂㐅', '玉王', '户戶', '厂𠂆', '亏亐', '止龰', '亼亽', '日曰', '邑阝', '阜阝',
  // The abbreviated top of 尚 as a sound part (堂 常 掌 賞 當 党). A meaning
  // tree group only: SAME_PART in componentBreakdown.js does not hold it.
  '尚龸',
];
const FORM = new Map();
for (const g of FORM_GROUPS) for (const f of g) if (!FORM.has(f)) FORM.set(f, [...g][0]);
const formOf = (c) => (c ? FORM.get(c.normalize('NFKC')) ?? c.normalize('NFKC') : null);

const HAN = /\p{Script=Han}/u;
/**
 * The start of a simplification note: "Simplified from 開", and the same note
 * as "Unorthodox variant Simplified from 樂" or "From cursive script of 專".
 */
const SIMPLIFIED = '(?:(?:An? )?unorthodox variant )?(?:Simplified (?:from|form of)|From (?:the )?cursive script of)';
/** "Variant of 箇", "A popular variant of 弔", "Rare and unorthodox variant of 齊". */
const VARIANT = /^(?:An? )?(?:\w+ )?(?:and \w+ )?variant (?:form )?of (\S)/iu;
const firstHan = (s) => [...s].find((c) => HAN.test(c)) ?? null;

const KIND_OF_CODE = { p: 'picture', i: 'indicative', ic: 'compound', psc: 'compound', j: 'loan' };
const HEDGE = /\b(possibly|perhaps|probably|unclear|uncertain|disputed|unknown|inconclusive)\b/i;
/**
 * A line that gives rival readings of the glyph (白: "Two theories:"; 力:
 * "alternative interpretation, either an arm … or a wooden plough"; 永:
 * "Alternatively, pictogram of a person swimming"). "Other explanations"
 * (咸) follows a main reading, and so does a hedged alternative (因:
 * "Alternatively, possibly …") or one about the word, not the glyph (井:
 * "Alternatively, original character of 刑"): no rival.
 */
const RIVALS =
  /\b(?:two|various|several|multiple|different) (?:different |possible )*(?:theories|interpretations|explanations)\b|^conflation of|alternative interpretation|matter of debate|\b(?:likely|may have)\b.*\b(?:pictogram|ideogram)|^(?:alternatively|otherwise),? (?:it's )?(?:an? |the )?(?:pictogram|ideogram|according|open)/i;

/** The lead of a line that calls its reading an error (Shuowen "erroneously", "mistakes it for"). */
const ERROR = /\b(?:erroneous(?:ly)?|mistakes?|mistaken(?:ly)?|incorrect(?:ly)?|wrongly)\b/i;

/**
 * The origin of one character from the sources, before any stroke match.
 * Gives { kind, source, parts: [{ c, role }], story?, simplifiedFrom?, replaced? }.
 * kind: compound | picture | indicative | loan | contested | unknown.
 */
function originOf(char, src, seen = new Set(), asPart = false) {
  if (seen.has(char)) return { kind: 'unknown', source: null, parts: [] };
  const origin = originFrom(char, src, seen, asPart);
  const trad = simplifiedTradOf(char, src);
  if (!trad) return origin;
  // A simplified form with no Wiktionary text (#699): the parts of the
  // traditional origin stay, and the type and the story say what it is. The
  // story of the traditional form names parts that the form does not draw.
  const { storyMissing, ...rest } = origin;
  return { ...rest, simplified: true, simplifiedFrom: trad, story: `Simplified from ${trad}.` };
}

/**
 * The traditional form of a simplified form with no Wiktionary text, from
 * CC-CEDICT (#699), or undefined. An override, a loan and a side form keep
 * their origin. Of two or more forms, the one that Wiktionary redirects to
 * comes first, in its order (仅: 僅, not 奴; 尽: 盡, not 儘), then the one of an
 * HSK word. A form built from
 * the character is no traditional form of it (从 of 從).
 */
function simplifiedTradOf(char, src) {
  const forms = (src.cedictTrad?.[char] ?? []).filter((t) => t !== char);
  if (!forms.length || hasOverride(char, src) || formOf(char) !== char) return undefined;
  if (src.loans[char] || src.loanTrad[char]) return undefined;
  const g = src.glyphs[char];
  if (g && (g.liushu?.length || (g.text ?? '').trim())) return undefined;
  const trad =
    (g?.redirects ?? []).find((r) => forms.includes(r)) ??
    forms.find((t) => src.tradForms[char]?.has(t)) ??
    forms[0];
  return src.quiet || !builtFrom(trad, char, src) ? trad : undefined;
}

/** The origin of one character, before the simplified rule of originOf. */
function originFrom(char, src, seen, asPart) {
  seen.add(char);
  // Our own overrides (origins.json) correct Make Me a Hanzi, so they apply
  // only where Wiktionary has no type tag: a tagged reading is better (務:
  // phonetic 敄 + semantic 力, where the override names 矛 inside 敄). A line
  // of the review pass, with a reason, applies over a tag too (#618).
  if (hasOverride(char, src))
    return overrideOrigin(char, src.origins[char]);
  const g = src.glyphs[char];
  const mm = src.mmah.get(char);
  const loan = src.loans[char];

  // A side form (亻 氵 灬) takes the origin of its full form.
  const full = formOf(char);
  if (full !== char && !g?.liushu?.length) {
    const base = originOf(full, src, seen, asPart);
    return { ...base, story: base.story ? `Side form of ${full}. ${base.story}` : `Side form of ${full}`, sideOf: full };
  }

  // A simplified form takes the origin of its traditional form.
  const first = g && parseSimplified(g);
  if (g && simplificationGap(g, first)) src.simplificationGaps?.push({ char, detail: g.text.split('\n')[0] });
  // A Glyph origin section can tell two characters of one shape: its own
  // origin (the type tag) and the simplification of another character. 开 is
  // 干 + 干 (the origin of 幵) and also "Simplified from 開"; 厂 is a cliff and
  // also "Simplified from 厰". A whole character takes the simplification that
  // an HSK word pairs it with (开 of 開始 → 開), else its own origin. A part
  // inside another character takes its own origin: the 厂 of 原 is the cliff.
  // A section with no type tag gives only the simplification.
  const own = !!g?.section && g.liushu?.length > 0;
  const paired = g?.section ? simplificationsOf(g.text).find((n) => src.tradForms[char]?.has(n.from)) : null;
  const simp = !g?.section ? first : own ? (asPart ? null : paired ?? null) : paired ?? first;
  // A redirect sends a page to the page of its word. On a page with no glyph
  // origin, the redirect gives the origin. On a section with no type tag, it
  // counts only when an HSK word pairs it with this character: a redirect can
  // name a younger form (屮 → 草). A redirect is no simplification when the
  // target is built from this character: 从 redirects to 從 (辵 + 从), 囗 to
  // 國 (囗 + 或), 廾 to 拱 (扌 + 共, 共 = 廾 + 口). Such a character is the
  // older one, and keeps an origin of its own. One such target is enough: 从
  // also redirects to 叢.
  const cedict = simplifiedTradOf(char, src);
  // On an entry with no text, a redirect can point to a variant or to one
  // sense (閻 → 豔), not to a traditional form. With CC-CEDICT given, such a
  // redirect counts only when an HSK word pairs the two (#699).
  const redirects = cedict
    ? [cedict]
    : !g
    ? []
    : g.section
      ? own
        ? []
        : (g.redirects ?? []).filter((r) => src.tradForms[char]?.has(r))
      : g.liushu?.length === 0 && !g.text
        ? (g.redirects ?? []).filter((r) => r !== char && (!src.cedictTrad || src.tradForms[char]?.has(r)))
        : [];
  const redirect =
    src.quiet || !redirects.some((r) => builtFrom(r, char, src)) ? redirects[0] : undefined;
  // A note can name a variant with no entry (龙: "Simplified from 𢅛, a variant
  // form of 龍"): the redirect then gives the origin.
  const noted = simp?.from && !src.glyphs[simp.from] && redirect ? redirect : simp?.from;
  const trad = noted ?? redirect ?? src.loanTrad[char];
  // A variant takes the origin of the form it varies (强 of 強), with the
  // usual rules: a named part that is not drawn makes it an atom.
  const variant = !g?.liushu?.length && VARIANT.exec(g?.text ?? '')?.[1];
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
  // A form that leads to no origin (侠 → 俠, 说 → 説: entries with no glyph
  // origin; 温 → 溫, whose parts are named only in words) gives way to the own
  // entry of Make Me a Hanzi.
  // A compound named only in words gives way only when Make Me a Hanzi agrees
  // on its type: 尋 is a compound of meanings, so 寻 takes no sound part.
  const agrees = (t) => (src.glyphs[t]?.liushu ?? []).includes('psc') === (mm?.etymology?.type === 'pictophonetic');
  const deadEnd =
    tradBase &&
    !tradBase.story &&
    !tradBase.parts.length &&
    mm?.etymology &&
    (tradBase.kind === 'unknown' || (tradBase.unnamed && agrees(trad)));
  if (tradBase && !deadEnd) {
    const base = tradBase;
    const replaced = simp?.replaced ?? {};
    const simplify = (list) => list.map((part) => {
      // The form that the traditional character draws can be this character
      // itself (畝: 田 as 亩): the part is then drawn as itself.
      const { as, ...plain } = part;
      const p = as === char ? plain : part;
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
      replacedForms: simp?.forms?.length ? simp.forms : undefined,
      // The traditional origin has a sound part, even when the simplification took it away (鸡 of 鷄).
      phonetic: base.phonetic || base.parts.some((p) => p.role === 'sound') || undefined,
      story: base.story,
      source: base.source ? `${base.source} via ${trad}` : `via ${trad}`,
    };
  }

  // Wiktionary says that nobody knows the origin (是: "Unclear. Possibly …";
  // 克: "Origin uncertain. …", #700).
  // The guess after it is no story.
  if (g && !g.liushu?.length && /^(unclear|uncertain|unknown|origin (?:unknown|uncertain|unclear)|obscure)\b/i.test(g.text ?? ''))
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
    // tiptoes"; 佩: "A compound of 人 + 凡 + 巾"; 磊: "Triplication of 石").
    // A line that names a sound or a rebus is no such compound.
    const lead = line.replace(/^(?:a compound of|in (?:the )?current form,)\s*/i, '');
    // "Duplication of 柰 or 祟" names no one part.
    const copies = /^(?:duplication|triplication) of \p{Script=Han}(?![^.]*\bor\b)/iu.test(lead);
    if ((copies || /^\p{Script=Han}[^.]*?\+\s*\p{Script=Han}/u.test(lead)) && !/semantic|phonetic|rebus|borrow/i.test(lead)) {
      const body = lead.replace(/\([^)]*\)/g, ' ').split(/[.–—;:]/)[0];
      const named = copies ? parseCompound(body, false).map((p) => p.c) : body.split('+').map(firstHan).filter(Boolean);
      if (named.length > 1 && !HEDGE.test(line)) {
        const story = storyOf(char, src, ['ic'], loan);
        if (onlyParts(lead)) delete story.storyMissing;
        return { kind: 'compound', source: 'wiktionary', parts: named.map((c) => ({ c, role: 'meaning' })), ...story };
      }
    }
  }

  if (g && g.liushu?.length) {
    const kinds = new Set(g.liushu.map((x) => KIND_OF_CODE[x]).filter((k) => k && k !== 'loan'));
    const line = g.text.split('\n')[0];
    const story = storyOf(char, src, g.liushu, loan);
    if (kinds.size > 1 || (kinds.size === 1 && HEDGE.test(line.split(':')[0])))
      return { kind: 'contested', source: 'wiktionary', parts: [], story: story.story, note: line };
    if (kinds.size === 0) return { kind: 'loan', source: 'wiktionary', parts: [], ...story };
    const kind = [...kinds][0];
    const rival = g.liushu.includes('psc') ? null : g.text.split('\n').slice(0, 3).find((l) => RIVALS.test(l));
    // A picture with rival readings is disputed. So is a compound with a
    // whole other origin (亼: "Otherwise, it's an open mouth 口 reversed").
    if (rival && (kind !== 'compound' || /^(?:alternatively|otherwise)\b/i.test(rival)))
      return { kind: 'contested', source: 'wiktionary', parts: [], story: story.story, note: line };
    // A compound whose parts are agreed, but not what they show (審: "There
    // are two theories about 田"), splits and needs no story.
    if (rival) delete story.storyMissing;
    if (kind !== 'compound') return { kind, source: 'wiktionary', parts: [], ...story };
    // An entry can give one reading per line (埋: "Originally written 薶, …:
    // 艸 + 貍", then "Later changed to 埋, …: 土 + 里"). The tree takes the
    // first reading whose parts are drawn.
    // A reading that Wiktionary calls an error is no reading (李: "Shuowen
    // erroneously remarks that this is … semantic 木 + phonetic 子") (#700).
    const lines = g.text.split('\n').slice(0, 4).filter((l) => !ERROR.test(l.split(':')[0]));
    const parse = (psc) => lines.map((l) => parseCompound(l, psc)).filter((r) => r.length > 1);
    let readings = parse(g.liushu.includes('psc'));
    // An entry tagged both ways can give only its meaning reading, with "+"
    // (体: "Ideogrammic compound: 亻 + 本"). Its sound reading, if any, comes first.
    if (readings.length === 0 && g.liushu.includes('ic')) readings = parse(false);
    // A line that names its parts and says no more (宮: "宀 + 呂") gives no
    // story to source: its parts say it all, as in a meaning-and-sound compound.
    if (onlyParts(line)) delete story.storyMissing;
    // A compound whose text names its parts in words, not with "+" (从: "a
    // person (人) walking with another person"), is no dispute: its parts are
    // not named, so it does not split.
    if (readings.length === 0) return { kind: 'compound', source: 'wiktionary', parts: [], unnamed: true, ...story };
    return { kind, source: 'wiktionary', parts: readings[0], altParts: readings.slice(1), ...story };
  }

  // Wiktionary is silent: Make Me a Hanzi.
  const e = mm?.etymology;
  if (!e) return { kind: loan ? 'loan' : 'unknown', source: null, parts: [], story: loan ?? ownStory(char, src) };
  if (e.type === 'pictographic') return { kind: 'picture', source: 'mmah', parts: [], story: ownStory(char, src) ?? e.hint };
  if (e.type === 'pictophonetic') {
    const parts = [];
    if (e.semantic) parts.push({ c: e.semantic, role: 'meaning' });
    if (e.phonetic) parts.push({ c: e.phonetic, role: 'sound' });
    return { kind: 'compound', source: 'mmah', parts };
  }
  // An "ideographic" entry can still name its sound part (炸: "A sudden 乍
  // flame 火; 乍 also provides the pronunciation"). With one other part, that
  // is a meaning-and-sound origin.
  const sound = /(\p{Script=Han})\s+also\s+provides\s+the\s+pronun(?:ci)?ation/u.exec(e.hint ?? '')?.[1];
  const others = [...new Set([...(e.hint ?? '').split(';')[0]].filter((c) => HAN.test(c) && c !== sound))];
  if (sound && others.length === 1)
    return { kind: 'compound', source: 'mmah', parts: [{ c: others[0], role: 'meaning' }, { c: sound, role: 'sound' }] };
  // A story of Make Me a Hanzi alone is no evidence for a split: many are
  // folk stories (乏: "a foot running into a wall 丿"; 冬: "a man walking on
  // ice"). The character is an atom with no story, until Wiktionary or our own
  // stories file gives one.
  return { kind: 'unknown', source: e.type === 'ideographic' ? 'mmah' : null, parts: [], story: loan ?? ownStory(char, src) };
}

/**
 * Whether the origin of `target` names `char` as a part, at most `depth`
 * levels down. The check reads the origins without side effects: it records
 * no gap and uses no story.
 */
function builtFrom(target, char, src, depth = 3) {
  if (depth === 0) return false;
  // A quiet read takes the first redirect, so two pages that redirect to each
  // other do not loop.
  const quiet = { ...src, quiet: true, simplificationGaps: undefined, usedStories: undefined };
  // The composition clause of the entry can name the character in words (蟲:
  // "Triplication of 虫"), which gives no parts.
  const line = src.glyphs[target]?.text?.split('\n')[0] ?? '';
  const clause = line.slice(line.indexOf(':') + 1).replace(/\([^)]*\)/g, ' ').split(/[.–—;]/)[0];
  if (/:/.test(line) && Array.from(clause).some((c) => formOf(c) === formOf(char))) return true;
  const parts = originOf(target, quiet, new Set([char])).parts ?? [];
  return parts.some(
    (p) => p.c && (formOf(p.c) === formOf(char) || (p.c !== target && builtFrom(p.c, char, quiet, depth - 1))),
  );
}

/**
 * The origin that an entry of origins.json gives. It has the shape of a Make
 * Me a Hanzi etymology, or is null for no origin. A meaning-and-sound entry
 * names its parts; its hint is a gloss of the meaning part, not a story. An
 * ideographic entry names its parts in its story, each a meaning part.
 */
const hasOverride = (char, src) =>
  !!src.origins &&
  Object.prototype.hasOwnProperty.call(src.origins, char) &&
  (!src.glyphs[char]?.liushu?.length || !!src.reviewedOrigins?.has(char));

/** A part of an origins.json entry: `"木"`, or `{ c, as }` for a part drawn as another form. */
const overridePart = (p, role) => (typeof p === 'string' ? { c: p, role } : { c: p.c, as: p.as, role });

function overrideOrigin(char, o) {
  if (!o) return { kind: 'unknown', source: 'ours', parts: [] };
  if (o.type === 'pictographic') return { kind: 'picture', source: 'ours', parts: [], story: o.hint };
  // Two or more readings that the sources leave open (#618). With no parts
  // named, no split. An entry can name the parts that every reading draws:
  // `semantic` when all readings agree on the meaning part (扌 in 拋), and
  // `disputed` for a part whose role the readings do not agree on.
  if (o.type === 'contested') {
    const parts = [
      ...[].concat(o.semantic ?? []).map((p) => overridePart(p, 'meaning')),
      ...[].concat(o.disputed ?? []).map((p) => overridePart(p, 'disputed')),
    ];
    return { kind: 'contested', source: 'ours', parts, story: o.hint };
  }
  if (o.type === 'pictophonetic') {
    // Each side is one part or a list: two meaning parts (愛: 心 + 夊), or two
    // sound parts and no meaning part (幹: 倝 + 干) (#700). A part can be drawn
    // as another form (孰: 𦎫, now 享).
    const parts = [
      ...[].concat(o.semantic ?? []).map((p) => overridePart(p, 'meaning')),
      ...[].concat(o.phonetic ?? []).map((p) => overridePart(p, 'sound')),
    ];
    return { kind: 'compound', source: 'ours', parts };
  }
  // `parts` names the meaning parts in order, a part as many times as it is
  // drawn (从: 人 + 人). A part `{ c, as }` is drawn as another form, which the
  // source names (埶: 木, now 圥). Else each Han character of the hint names one part.
  const named = o.parts ?? [...new Set(Array.from(o.hint ?? '').filter((c) => c !== char && HAN.test(c)))];
  if (named.length === 0) return { kind: 'unknown', source: 'ours', parts: [], story: o.hint };
  return { kind: 'compound', source: 'ours', parts: named.map((p) => overridePart(p, 'meaning')), story: o.hint };
}

/**
 * The text of an entry after its "Simplified from" sentence: the rest of its
 * first line ("Simplified from 𩠐 (巛 → 丷). Originally pictogram …"), or else
 * its next line (為: "Simplified from 爲." then the origin of 爲).
 */
function afterSimplified(text) {
  const [first, ...rest] = text.split('\n');
  const after = first.replace(new RegExp(`^${SIMPLIFIED}[^.]*\\.\\s*`, 'iu'), '');
  if (after !== first && after.trim()) return [after, ...rest].join('\n').trim();
  return after === first ? '' : rest.join('\n').trim();
}

/** Every "Simplified from" note of a text, on any line (开: "Also Simplified from 開"). */
function simplificationsOf(text) {
  return (text ?? '')
    .split('\n')
    .map((line) => parseSimplified({ text: line.replace(/^Also /u, '') }))
    .filter(Boolean);
}

/**
 * "Simplified from 鷄 (奚 → 又 and 鳥 → 鸟)", at the start of the text or at
 * the start of a later sentence of its first line (杀: "Phonetic and vulgar
 * form of 殺. Simplified from 殺 (殳 → ∅ and 丶 → ∅).").
 */
function parseSimplified(g) {
  const first = (g.text ?? '').split('\n')[0];
  const note = `${SIMPLIFIED} (\\S)(?:\\s*\\(([^)]*)\\))?`;
  const m = new RegExp(`^${note}`, 'iu').exec(g.text ?? '') ?? new RegExp(`\\.\\s+${note}`, 'iu').exec(first);
  if (!m) return null;
  const replaced = {};
  // Every form on the right of an arrow, an IDS too (將 → ⿰丬夕): the forms
  // that the simplified character draws in place of the old ones (#700).
  const forms = [];
  for (const r of (m[2] ?? '').matchAll(/(\S+)\s*→\s*(\S+)/g)) {
    const a = firstHan(r[1]);
    const b = firstHan(r[2]);
    if (a) replaced[a] = b ?? '';
    for (const c of r[2]) if (HAN.test(c) && !forms.includes(c)) forms.push(c);
  }
  return { from: m[1], replaced, forms };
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
    // "Triplication of 口", "two 戈": the part, as many times as the line says.
    const copies = /^\s*(duplication of|triplication of|two|three|four)\s+(\p{Script=Han})/iu.exec(piece);
    if (copies) {
      const n = { 'duplication of': 2, 'triplication of': 3, two: 2, three: 3, four: 4 }[copies[1].toLowerCase()];
      for (let i = 0; i < n; i++) parts.push({ c: copies[2], alts: [], role: 'meaning' });
      continue;
    }
    // "大 or 文": either form names the part.
    const names = piece.split(/\bor\b/).map(firstHan).filter(Boolean);
    if (names.length) parts.push({ c: names[0], alts: names.slice(1), role: 'meaning' });
  }
  return parts.length > 1 ? parts : [];
}

/**
 * Whether a line of a compound names only its parts, their glosses and the
 * type, and pointers to other characters: "Ideogrammic compound (會意): 宀 +
 * 呂", "duplication of 夫", "口 + 口. Unrelated to 雚".
 */
function onlyParts(line) {
  return (
    line
      .replace(/^[^:]*:/, '')
      // A pointer to another character is no story (吅: "Unrelated to 雚").
      .replace(/\b(?:unrelated to|compare|see also)\b[^.]*\.?/gi, '')
      .replace(/\([^)]*\)/g, '')
      .replace(/\p{Script=Han}/gu, '')
      .replace(/\b(?:duplication|triplication|of)\b/gi, '')
      .replace(/[+.,;\s]/g, '') === ''
  );
}

/** The story of a character in the stories file, our own words, or undefined. */
function ownStory(char, src) {
  if (!src.stories || !Object.prototype.hasOwnProperty.call(src.stories, char)) return undefined;
  src.usedStories?.add(char);
  return src.stories[char];
}

/** The Make Me a Hanzi type that agrees with each Wiktionary type code. */
const AGREES = { p: 'pictographic', i: 'ideographic', ic: 'ideographic' };

/**
 * The story of a character whose Wiktionary entry gives the type codes
 * `codes`: `{ story }`, or `{ storyMissing }` when no source gives one. A loan
 * tells its borrowing (the loans file). Then the stories file, then Make Me a
 * Hanzi when its type agrees with one of the codes. A meaning-and-sound
 * compound has no story: its roles say it all.
 */
function storyOf(char, src, codes, loan) {
  if (loan) return { story: loan };
  const own = ownStory(char, src);
  if (own) return { story: own };
  if (codes.includes('psc')) return {};
  const e = src.mmah.get(char)?.etymology;
  if (e?.hint && codes.some((code) => AGREES[code] === e.type)) return { story: e.hint };
  return { storyMissing: char };
}

/**
 * A simplification note that does not parse: the entry says "Simplified
 * from", but gives no form, or names the change in words, not as A → B
 * (汉: "elimination of right component to 又").
 */
function simplificationGap(g, simp) {
  if (!new RegExp(`^${SIMPLIFIED}\\b`, 'iu').test(g.text ?? '')) return false;
  if (!simp) return true;
  const note = new RegExp(`^${SIMPLIFIED} \\S\\s*\\(([^)]*)\\)`, 'iu').exec(g.text)?.[1];
  return !!note && Object.keys(simp.replaced).length === 0;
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
    // An origin part can sit inside a named part too.
    if (n.p) queue.push(...n.p);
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

/** The turn of each stroke of `strokes` in `top` from the same stroke of `c`, in degrees. */
const turnsOf = (top, strokes, c, medians) =>
  strokes.map((s, k) => {
    const x = Math.abs(strokeDirection(medians[top][s]) - strokeDirection(medians[c][k])) % 360;
    return x > 180 ? 360 - x : x;
  });

/**
 * Marks each part that its parent draws with other strokes than the
 * character alone: 才 in 在 is 一 丿 丨, not 一 亅 丿. A squashed part keeps
 * its stroke directions (禾 in 和), so a part is changed when two strokes turn
 * by more than 25 degrees, or one by more than 60.
 */
function markChanged(node, top, medians) {
  for (const p of node.parts ?? []) {
    // A sound part that lost strokes is a changed form (余 in 茶 has 6 of its
    // 7). A split of it that names only shapes is a coincidence of that form,
    // so it goes: 楞 in 愣 is not 罒 and 方. A part with more strokes than its
    // character is no news: 艹 has 4 strokes in a traditional 苗.
    const full = medians[p.c]?.length;
    if (full > p.s.length && p.role === 'sound') {
      if (!p.writtenFor && !p.named) p.changed = true;
      if (p.parts?.every((q) => q.role === 'shape')) delete p.parts;
    }
    if (p.c && p.role !== 'shape' && medians[top] && medians[p.c]?.length === p.s.length) {
      const turns = turnsOf(top, p.s, p.c, medians);
      if (turns.filter((x) => x > 25).length >= 2 || turns.some((x) => x > 60)) p.changed = true;
    }
    markChanged(p, top, medians);
  }
}

/**
 * Whether the strokes `strokes` of `top` draw the character `c`: as many
 * strokes, in the same order, each in about the same direction. The count
 * alone is a coincidence (稽: 禾 and 尤 have the 9 strokes of 頁).
 */
function drawnAs(top, strokes, c, medians) {
  if (!medians[top] || medians[c]?.length !== strokes.length) return false;
  const turns = turnsOf(top, strokes, c, medians);
  return turns.filter((x) => x > 25).length < 2 && turns.every((x) => x <= 60);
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
 * The roles whose part shows no label and no pinyin (REVIEW.md rule 16,
 * #700): the part is there by its form, so the character that names its
 * strokes (丅 in 嚴, 友 in 爰) says nothing about it. The label of a disputed
 * part would take the side of one reading.
 */
const UNNAMED_ROLES = new Set(['shape', 'empty', 'disputed']);

/**
 * The groups of the stroke index that hold exactly `strokes`, as few as can
 * be: a named group is one piece, and a group with no name opens into its
 * parts. A stroke that no group holds alone is a piece of its own.
 */
function piecesOf(node, strokes) {
  const one = nodeWithStrokes(node, strokes);
  if (one && (one.c || !one.p)) return [one];
  const want = new Set(strokes);
  const out = [];
  const visit = (n) => {
    for (const q of n.p ?? []) {
      if (!q.s.some((s) => want.has(s))) continue;
      if (q.s.every((s) => want.has(s)) && (q.c || !q.p)) out.push(q);
      else visit(q);
    }
  };
  visit(node);
  const held = new Set(out.flatMap((q) => q.s));
  for (const s of strokes) if (!held.has(s)) out.push({ c: null, s: [s] });
  return out.sort((a, b) => a.s[0] - b.s[0]);
}

/**
 * The pinyin that a node shows (#618): a sound part always shows its pinyin,
 * and any other node only when its character is a word. A side form (氵 扌
 * 辶) and a shape that is no character show none. With no `words` (a test
 * fixture), every node keeps the pinyin of the stroke index.
 */
function shownPinyin(char, y, role, src) {
  if (UNNAMED_ROLES.has(role)) return undefined;
  if (role === 'sound') {
    // A side form gives the sound of its full form (𦍌 of 羊: yáng). Make Me a
    // Hanzi has a stray reading for some side forms. 𠂆 has a reading of its
    // own (yì), and only some of its uses are 厂.
    const full = char && formOf(char);
    // A character that is a word reads as itself, though it looks like another
    // form (曰 in 汩 is yuē, not the rì of 日).
    const ownWord = src.words?.has(char);
    if (full && full !== char && char !== '𠂆' && !ownWord && src.pinyinOf(full).length) return src.pinyinOf(full)[0];
    return y ?? (char ? src.pinyinOf(char)[0] : undefined);
  }
  if (!src.words) return y;
  return char && src.words.has(char) ? y : undefined;
}

/**
 * A form with two origins (#618): 月 is the moon or the flesh ⺼, and 阝 is
 * the hill 阜 or the town 邑. `byForm` in the labels file gives a label for
 * each form that an origin can name. When the origin of the parent names one
 * (semantic ⺼ in 肝, 邑 in 都), the part takes the label, the story and the
 * pinyin rule of that form, and `w` names it. When the origin names the
 * drawn form itself (月 in 明), only the label changes. A shape part, or a
 * form that no origin names, keeps the label that names both.
 */
function applyForm(child, parent, src, parentStrokes) {
  const forms = src.byForm[child.c];
  if (!forms || child.role === 'shape') return;
  const form = sideForm(child, parentStrokes) ?? child.writtenFor ?? child.named ?? child.c;
  if (forms[form] === undefined) return;
  src.usedForms.add(`${child.c} as ${form}`);
  // A label for this one parent (inOrigin) still comes first.
  if (src.labelIn(child.c, parent) === undefined) child.l = forms[form];
  if (form === child.c) return;
  child.writtenFor = form;
  // A side form of the drawn form (⺼ of 月) takes the origin of the drawn
  // form, the moon: only its line in the stories file tells it. A quiet read
  // of another form (肉) records no gap.
  const quiet = { ...src, quiet: true, simplificationGaps: undefined };
  const fallback = formOf(form) === formOf(child.c) || src.finalGate ? undefined : originOf(form, quiet).story;
  child.story = ownStory(form, src) ?? fallback;
  // The drawn form reads as itself (yuè), not as the named form: only a sound part shows pinyin.
  if (child.role !== 'sound') child.y = undefined;
}

/**
 * The full form of a side form that its side names (#700). The Unicode
 * NamesList gives ⻖ (U+2ED6) as the variant of radical 170 阜 "used on left
 * side", and ⻏ (U+2ECF) as the variant of radical 163 邑 "used on right
 * side": https://www.unicode.org/Public/UCD/latest/ucd/NamesList.txt. An
 * origin that names only 阝 (阻: "semantic 阝") leaves the side to tell
 * which: the first strokes of the parent are its left side, the last its
 * right. A form that the origin names (阜 in 陳, 邑 in 都) comes first.
 */
const SIDES = { '⻖': '阜', '⻏': '邑' };
function sideForm(child, parentStrokes) {
  const named = child.writtenFor ?? child.named ?? child.c;
  if (SIDES[named]) return SIDES[named];
  if (named !== '阝' || child.c !== '阝' || !parentStrokes?.length) return undefined;
  const first = Math.min(...parentStrokes);
  const last = Math.max(...parentStrokes);
  if (child.s.includes(first) && !child.s.includes(last)) return '阜';
  if (child.s.includes(last) && !child.s.includes(first)) return '邑';
  return undefined;
}

/**
 * A part drawn as another form (#618): the origin of the parent names 丂 in
 * 可, and the strokes draw 丁. The part is the named form: it takes the
 * label, the story, the type and the pinyin rule of 丂, and `w` names it. The
 * split of the drawn form is a coincidence of shape, so the part shows no
 * parts. Only a sound part shows pinyin: the sound of the named form. `byForm` comes
 * first, and a label for one parent (inOrigin) comes before both.
 */
function asWrittenFor(child, parent, src) {
  const form = child.writtenFor;
  if (!form || form === child.c || src.byForm[child.c]?.[form] !== undefined) return child;
  const quiet = { ...src, quiet: true, simplificationGaps: undefined };
  const origin = originOf(form, quiet, new Set(), true);
  const label = src.labelOf?.(form);
  if (label && src.labelIn(child.c, parent) === undefined) child.l = label;
  child.kind = origin.kind === 'compound' ? 'fused' : origin.kind;
  if (origin.kind === 'compound') child.fusedFrom = 'compound';
  // The type of the named form's own origin: 唯 is a meaning-and-sound
  // compound, though the part shows none of its parts (#700).
  child.phonetic = origin.phonetic || (origin.parts ?? []).some((p) => p.role === 'sound') || undefined;
  child.source = origin.source;
  child.simplified = origin.simplified;
  child.story = ownStory(form, src) ?? (src.finalGate && !origin.simplified ? undefined : origin.story);
  // The drawn form reads as itself (关 guān), not as the named form (絲 sī):
  // only a sound part shows pinyin, the sound of the named form.
  child.y = child.role === 'sound' ? src.pinyinOf(form)[0] : undefined;
  delete child.parts;
  return child;
}

/**
 * The meaning tree of `char`, drawn by the stroke index node `index`
 * ({ c, s, l, y, p } from a breakdown file). Gives a node
 * { c, s, l, y, role, kind, story, source, parts?, gaps[] }.
 */
function meaningTreeOf(char, index, src, role = null, path = []) {
  const origin = originOf(char, src, new Set(), role !== null);
  // The stories file comes first, for every type (#618). After the final gate
  // of the review pass, it is the only source of a story.
  // The template story of a simplified form is no prose of a source: it
  // stays after the final gate too.
  const own = ownStory(char, src);
  const story = own ?? (src.finalGate && !origin.simplified ? undefined : origin.story);
  const parent = path[path.length - 1];
  const node = {
    c: char,
    s: index.s,
    l: UNNAMED_ROLES.has(role) ? null : (parent && src.labelIn?.(char, parent)) ?? index.l,
    y: shownPinyin(char, index.y, role, src),
    role,
    kind: origin.kind,
    story,
    source: origin.source,
    note: origin.note,
    simplifiedFrom: origin.simplifiedFrom,
    simplified: origin.simplified,
    // The origin has a sound part, even when a simplification took it away (汉).
    phonetic: origin.phonetic || (origin.parts ?? []).some((p) => p.role === 'sound') || undefined,
    // Wiktionary and Make Me a Hanzi disagree on the type, and the stories
    // file has no line: the part shows its role and no story.
    gaps: origin.storyMissing && !story ? [{ type: 'no story', part: origin.storyMissing, detail: '' }] : [],
  };
  if (path.includes(char)) return node;
  // A shape is there by its form. The origin of the character that draws it
  // (幸 = 犬 + 羊) is no part of this tree (執: handcuffs, now 幸), so a shape
  // never opens, and the story of a compound, which names those parts, goes.
  if (role === 'shape') {
    if (origin.kind === 'compound') Object.assign(node, { kind: 'shape', story: undefined, simplified: undefined, phonetic: undefined, gaps: [] });
    return node;
  }
  if (origin.kind === 'picture') {
    const parts = pictureParts(char, index, src);
    if (parts) {
      node.parts = parts.map((found) => meaningTreeOf(found.c, found, src, 'meaning', [...path, char]));
      return node;
    }
  }
  // A disputed origin splits only when its override names the parts.
  const splits = origin.kind === 'compound' || (origin.kind === 'contested' && origin.parts.length > 0);
  if (!splits) return withShapes(node, index, src, [...path, char]);
  if (origin.unnamed) {
    node.gaps.push({ type: 'no parts', part: '', detail: (src.glyphs[char]?.text ?? '').split('\n')[0].slice(0, 80) });
    node.kind = 'fused';
    node.fusedFrom = 'compound';
    return withShapes(node, index, src, [...path, char]);
  }

  // A part can be drawn as a variant form of it (閒 as 間 in 簡), or as the
  // simplified form of that variant (间 in 简).
  const namesOf = (p) =>
    p.as ? [p.as] : [p.c, ...(p.c === '肉' ? ['⺼'] : []), ...(p.alts ?? []), p.alt, ...(src.variantForms?.[p.c] ?? []).flatMap((v) => [v, src.simpOf[v]])].filter(
      Boolean,
    );
  /** A drawn group under the name `c`: the stroke index gave it no name, or a look-alike's. */
  const renamed = (q, c) => ({ ...q, c, l: src.labelOf?.(c) ?? null, y: src.pinyinOf(c)[0] });
  /**
   * A group of a simplified form that the simplification note names: the
   * note gives the form that replaced an old part (緊: 臤 → 𰀡), and the
   * group has the stroke count of the form. AnimCJK can name it by a
   * look-alike (圣 for 𢀖 in 径, 収 for 𰀡 in 紧) or not at all. A form with
   * no stroke count in any source names nothing (〢 of 监).
   */
  const byNote = (q, others = []) => {
    const free = (origin.replacedForms ?? []).filter(
      (f) => f !== q.c && !parts.some((x) => x.c === f) && !others.some((x) => x.c === f),
    );
    const fit = free.filter((f) => src.formStrokes(f) === q.s.length);
    return fit.length === 1 ? renamed(q, fit[0]) : q;
  };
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
      parts.push({ c: found.c, s: found.s, l: null, role: 'empty', kind: 'empty', replaces: p.replaces, gaps: [] });
      continue;
    }
    const child = meaningTreeOf(found.c, found, src, p.role, [...path, char]);
    if (p.as) child.writtenFor = p.c;
    else if (p.c !== found.c) child.named = p.c;
    // The flesh ⺼ is 肉 as a part: 月 in 腻 is the 肉 that the origin names.
    if (p.c === '肉' && found.c !== '肉') child.named = '⺼';
    applyForm(child, char, src, index.s);
    if (p.as) asWrittenFor(child, char, src);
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
    const [p] = missing;
    // In a simplified form, the strokes left can be in no one group (颖: 顷
    // drawn around 禾).
    let drawn = nodeWithStrokes(index, rest) ?? (origin.simplifiedFrom && rest.length > 1 ? { c: null, s: rest, l: null } : null);
    // The strokes left are in no one group, but they draw the missing part
    // stroke by stroke: they are that part (命: 口 sits inside 叩, and the 5
    // strokes left are 令).
    if (!origin.simplifiedFrom && !drawn && rest.length > 1 && drawnAs(path[0] ?? char, rest, p.c, src.medians))
      drawn = { ...renamed({ s: rest }, p.c), p: src.partsAt(p.c, rest) ?? piecesOf(index, rest) };
    // A group that the stroke index leaves with no name, and that holds the
    // strokes of the missing part, is that part (腾: 朕; 颖: 頃 as 顷) (#700).
    const own = drawn && !drawn.c && [p.c, p.alt].find((n) => n && src.formStrokes(n) === drawn.s.length);
    if (own) drawn = renamed(drawn, own);
    else if (drawn && origin.simplifiedFrom) drawn = byNote(drawn);
    // A group with no name in a simplified form is left to the pieces below.
    if (drawn && !drawn.c && origin.simplifiedFrom) drawn = null;
    if (drawn && drawn.s.length > 1) {
      // In a simplified form, a drawn part that neither reads as the missing
      // part nor is its simplified character is a mark that replaced it (品 → 㐅
      // in 区): an empty part.
      const reads = (a, b) =>
        src.pinyinOf(a).some((x) => src.pinyinOf(b).some((y) => stripTone(x) === stripTone(y)));
      const same = drawn.c && (drawn.c === p.c || drawn.c === p.alt);
      if (origin.simplifiedFrom && !(drawn.c && (same || src.simpOf[p.c] === drawn.c || reads(drawn.c, p.c)))) {
        parts.push({ c: drawn.c, s: drawn.s, l: null, role: 'empty', kind: 'empty', replaces: p.c, gaps: [] });
        drawn.s.forEach((s) => taken.add(s));
        missing.length = 0;
        rest = [];
      }
    }
    if (missing.length === 1 && drawn) {
      const child = drawn.c
        ? meaningTreeOf(drawn.c, drawn, src, p.role, [...path, char])
        : { c: null, s: drawn.s, l: null, role: p.role, kind: 'unknown', gaps: [] };
      // The simplified form of the part (顷 of 頃) is the part, as a found part is.
      if (drawn.c && drawn.c === p.alt) child.named = p.c;
      // In a simplified form, a sound part that no source pairs with the
      // missing part replaced it as a new sound (因 for 垔 in 烟, 介 for 皆 in
      // 阶): it keeps its own name, label and sound (#701). A simplified form
      // of the part (韦 for 韋), or the form that the note gives (𢀖 for 巠), is
      // still that part.
      else if (drawn.c && origin.simplifiedFrom && p.role === 'sound' && !formPair(drawn.c, p.c, src) && !(origin.replacedForms ?? []).includes(drawn.c))
        child.replaces = p.c;
      else if (drawn.c !== p.c) child.writtenFor = p.c;
      applyForm(child, char, src, index.s);
      asWrittenFor(child, char, src);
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
    // A story line of the review pass tells the old form (#618): no gap then.
    if (!Object.prototype.hasOwnProperty.call(src.stories, char))
      node.gaps.push({ type: 'no strokes', part: missing.map((p) => p.c).join(' '), detail: reading.map((p) => p.c).join(' + ') });
    node.kind = 'fused';
    node.fusedFrom = origin.kind;
    withShapes(node, index, src, [...path, char]);
    // One missing part does not take away the roles of the others: a shape
    // that is a part of the origin keeps its role (局: 尸 is the meaning, and
    // only 句 is not found). Two or more missing parts prove nothing (疑).
    if (missing.length === 1)
      node.parts = node.parts?.map((shape) => parts.find((p) => p.c && p.c === shape.c && p.s.join() === shape.s.join()) ?? shape);
    return node;
  }
  const named =parts.filter((p) => p.role !== 'empty').flatMap((p) => p.s).length;
  if (named === 0 || (rest.length > named && !origin.simplifiedFrom)) {
    // The origin names only a small share of the strokes (沿: only 氵). A
    // split that is mostly "Not explained" teaches nothing: an atom.
    node.gaps.push({ type: 'too few strokes', part: '', detail: `${named}/${index.s.length} strokes` });
    node.kind = 'fused';
    node.fusedFrom = origin.kind;
    return withShapes(node, index, src, [...path, char]);
  }
  if (rest.length && !origin.simplifiedFrom) {
    parts.push({ c: null, s: rest, role: 'unexplained', kind: 'unexplained', gaps: [] });
  } else if (rest.length) {
    // In a simplified form, strokes that no part of the traditional origin
    // explains are the simplification: an empty part. Each piece keeps the
    // name that the stroke index or the simplification note gives it (罚: 罒
    // and 讠; 紧: 𰀡), so a story can name each shape (#700).
    // A form that another piece already shows names no second piece (伤: 𠂉 stays 𠂉 above 力).
    const found = piecesOf(index, rest);
    const pieces = found.map((q) => byNote(q, found));
    const shown = pieces.some((q) => q.c) ? pieces : [{ c: null, s: rest }];
    for (const q of shown)
      parts.push({ c: q.c ?? null, s: q.s, role: 'empty', kind: 'empty', replaces: `part of ${origin.simplifiedFrom}`, gaps: [] });
  }
  parts.sort((a, b) => a.s[0] - b.s[0]);
  node.parts = parts;
  if (origin.simplified && own === undefined) node.story = simplifiedStory(origin.simplifiedFrom, parts, src);
  return node;
}

/**
 * Whether a source gives `simp` as a form of `old`: a Wiktionary
 * simplification, redirect or replaced part (巠 → 𢀖), a one-character
 * CC-CEDICT entry, or a variant.
 */
const formPair = (simp, old, src) =>
  src.simpOf[old] === simp ||
  (src.cedictForms?.[simp] ?? []).includes(old) ||
  formOf(simp) === formOf(old) ||
  (src.partForms?.[old] ?? []).includes(simp) ||
  (src.variantForms?.[old] ?? []).includes(simp);

/**
 * The template story of a simplified form with no Wiktionary text (#699):
 * "Simplified from 撥: 发 replaces 發." A drawn part replaces a part of the
 * traditional origin only when a source pairs the two: a one-character
 * CC-CEDICT entry, or a Wiktionary simplification or redirect. No source
 * pairs 冫 with 氵, so 决 is only "Simplified from 決."
 */
function simplifiedStory(trad, parts, src) {
  const paired = (simp, old) => src.simpOf[old] === simp || (src.cedictTrad?.[simp] ?? []).includes(old);
  const replaced = parts
    .map((p) => [p.c, p.named ?? p.writtenFor])
    .filter(([simp, old]) => simp && old && simp !== old && paired(simp, old))
    .map(([simp, old]) => `${simp} replaces ${old}`);
  return `Simplified from ${trad}${replaced.length ? `: ${replaced.join(' and ')}` : ''}.`;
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
function shapePartsOf(index, src) {
  const out = [];
  for (const p of index.p ?? []) {
    if (p.p && (p.c === null || !p.l)) out.push(...shapePartsOf(p, src));
    else {
      // The label decides that the group stays one part, so the labels file keeps it.
      if (p.p && p.c) src.readLabels?.add(p.c);
      out.push(p);
    }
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
  const shapes = shapePartsOf(index, src);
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
// The build: the stroke index and the sources in, one breakdown file for each
// character out
// ---------------------------------------------------------------------------

/** The type of an origin, as the breakdown file names it for the type chip. */
const TYPE_OF_KIND = {
  picture: 'pictographic',
  indicative: 'ideographic',
  loan: 'loan',
  contested: 'contested',
  unclear: 'unclear',
};

/** The type of the origin of one node, or undefined. */
function typeOf(node) {
  // A fused part keeps the type of its origin: 共 is an ideogrammic compound,
  // though its modern form no longer shows the parts.
  if (node.simplified) return 'simplified';
  const kind = node.kind === 'fused' && node.fusedFrom ? node.fusedFrom : node.kind;
  if (kind === 'compound') {
    const sound = (node.parts ?? []).some((p) => p.role === 'sound' && p.c);
    return sound || node.phonetic ? 'pictophonetic' : 'ideographic';
  }
  return TYPE_OF_KIND[kind];
}

/**
 * One node of a meaning tree in the shape of the breakdown file:
 * `{ c, s, l, h?, y?, r?, k?, t?, w?, x?, p? }`. `r` is the role in the parent,
 * `k` the type of the node's own origin and `t` its story. `h` is the hint
 * name of a part with no label. Only the gloss hint reads it, as a cue for the
 * strokes: it is no claim about the origin, so the breakdown never shows it.
 */
function partOfFile(node) {
  const k = typeOf(node);
  return {
    c: node.c,
    s: node.s,
    l: node.l ?? null,
    ...(!node.l && node.hintName ? { h: node.hintName } : {}),
    ...(node.y ? { y: node.y } : {}),
    ...(node.role ? { r: node.role } : {}),
    ...(k ? { k } : {}),
    ...(node.story ? { t: node.story } : {}),
    ...(node.writtenFor ? { w: node.writtenFor } : {}),
    ...(node.changed ? { x: true } : {}),
    ...(node.parts?.length ? { p: node.parts.map(partOfFile) } : {}),
  };
}

/** The breakdown file of a meaning tree: `{ c, p, k?, t? }`, `p` null for an atom. */
function fileOf(tree) {
  const k = typeOf(tree);
  return {
    c: tree.c,
    p: tree.parts?.length ? tree.parts.map(partOfFile) : null,
    ...(k ? { k } : {}),
    ...(tree.story ? { t: tree.story } : {}),
  };
}

/** The gap types of origin-gaps.md, in the order of its tables. */
const GAP_TYPES = ['no strokes', 'too few strokes', 'no parts', 'sound far', 'no story', 'simplification'];

/**
 * The sources of the meaning trees, from the raw data:
 *
 * - `index`: the stroke index, the full tree of each character (`{ c, p }`
 *   by file name, from breakdownOf)
 * - `glyphs`: the glyph origins of Wiktionary (wiktionary-glyphs.json)
 * - `entries`: the Make Me a Hanzi map of parseMakeMeAHanzi
 * - `loans`: the loans file, `{ loans, simplified? }`
 * - `stories`: the stories file, character to one line in our own words
 * - `origins`: the overrides of origins.json
 * - `strokeCounts`: the stroke count of each character
 * - `medians`: optional, the median lines of the strokes, to mark a part that
 *   its parent draws with other strokes
 */
function sourcesOf({
  index,
  glyphs,
  entries,
  loans = {},
  stories = {},
  origins = {},
  strokeCounts,
  medians = {},
  formCounts = {},
  compositions = {},
  tradForms = {},
  cedictTrad = null,
  cedictForms = {},
  inOrigin = {},
  byForm = {},
  reviewedOrigins = new Set(),
  labels = {},
  names = {},
  words,
  finalGate = false,
}) {
  const simpOf = {};
  const partForms = {};
  for (const [c, g] of Object.entries(glyphs)) {
    if (!g) continue;
    const s = parseSimplified(g);
    if (s) simpOf[s.from] = c;
    // The replaced parts of a note (径: 巠 → 𢀖) pair a part with its form too.
    for (const [old, to] of Object.entries(s?.replaced ?? {})) if (!partForms[old]?.includes(to)) (partForms[old] ??= []).push(to);
    for (const r of g.redirects ?? []) if (!simpOf[r]) simpOf[r] = c;
  }
  // The variant forms of each character, from the entries that say so (間:
  // "Variant form of 閒 …"). A variant entry with a type tag is a character of
  // its own, so only an entry with no tag counts.
  const variantForms = {};
  for (const [c, g] of Object.entries(glyphs)) {
    if (!g || g.liushu?.length) continue;
    const of = VARIANT.exec(g.text ?? '')?.[1];
    if (of && of !== c) (variantForms[of] ??= []).push(c);
  }
  // The pinyin and the label of the parts that only the stroke index names (𢀖 jīng).
  const partPinyin = {};
  const partLabel = {};
  const collect = (ps) => {
    for (const p of ps ?? []) {
      if (p.c && p.y && !partPinyin[p.c]) partPinyin[p.c] = p.y;
      if (p.c && p.l && !partLabel[p.c]) partLabel[p.c] = p.l;
      collect(p.p);
    }
  };
  for (const file of Object.values(index)) collect(file.p);
  const firstSense = (c) => entries.get(c)?.definition?.split(/[;,]/)[0] ?? null;
  const src = {
    glyphs,
    mmah: entries,
    origins,
    reviewedOrigins,
    loans: loans.loans ?? {},
    loanTrad: loans.simplified ?? {},
    stories,
    usedStories: new Set(),
    words,
    finalGate,
    usedInOrigin: new Set(),
    byForm,
    usedForms: new Set(),
    // The label of a part in the origin of one parent (月 "flesh" in 肝).
    labelIn: (c, parent) => {
      const label = inOrigin[c]?.[parent];
      if (label === undefined) return undefined;
      src.usedInOrigin.add(`${c} in ${parent}`);
      return label;
    },
    readLabels: new Set(),
    simplificationGaps: [],
    simpOf,
    tradForms,
    cedictTrad,
    cedictForms,
    partForms,
    variantForms,
    medians,
    pinyinOf: (c) => {
      const own = entries.get(c)?.pinyin ?? [];
      if (own.length) return own;
      const other = names[c]?.y ?? partPinyin[c];
      return other ? [other] : [];
    },
    strokeCount: (c) => strokeCounts[c] ?? medians[c]?.length ?? null,
    /**
     * The stroke count of a form, rare forms too (#700): the medians, then
     * the AnimCJK medians, then the sum of the parts of its Wiktionary
     * composition (𰀡 is ⿲丨丨又: 4). Null when no source gives it.
     */
    formStrokes: (c, seen = new Set()) => {
      const n = src.strokeCount(c) ?? formCounts[c];
      if (n != null) return n;
      const ids = (compositions[c] ?? '').split(/\s|\(/)[0];
      if (!ids || seen.has(c)) return null;
      const comps = [...ids].filter((x) => HAN.test(x) && x !== c);
      if (!comps.length) return null;
      let sum = 0;
      for (const x of comps) {
        const k = src.formStrokes(x, new Set([...seen, c]));
        if (k == null) return null;
        sum += k;
      }
      return sum;
    },
    /** The parts of `c` in the stroke index, drawn with `strokes` of a character that holds it. */
    partsAt: (c, strokes) => {
      const file = Object.values(index).find((f) => f.c === c);
      const at = (ps) => ps?.map((p) => ({ ...p, s: p.s.map((s) => strokes[s]), ...(p.p ? { p: at(p.p) } : {}) }));
      return at(file?.p) ?? null;
    },
    // The labels file first: the label of a form that is drawn as another
    // form (丂 drawn as 丁) is in no stroke index.
    labelOf: (c) => {
      if (labels[c] === undefined) return partLabel[c] ?? names[c]?.l ?? firstSense(c);
      src.readLabels.add(c);
      return labels[c];
    },
    // The ordinary label of a part, for the gloss hint. It marks no label as
    // read, so that the build still finds the labels that no tree shows.
    hintNameOf: (c) => labels[c] ?? partLabel[c] ?? names[c]?.l ?? firstSense(c),
    firstSense,
    // A character that Wiktionary or Make Me a Hanzi calls a picture, in any of its types.
    isPicture: (c) =>
      c in origins && !glyphs[c]?.liushu?.length
        ? origins[c]?.type === 'pictographic'
        : (glyphs[c]?.liushu ?? []).includes('p') || entries.get(c)?.etymology?.type === 'pictographic',
    // A character that stands alone: in the main CJK block, with a reading.
    standalone: (c) => /^[一-鿿]$/u.test(c) && (entries.get(c)?.pinyin?.length ?? 0) > 0,
  };
  return src;
}

/**
 * The meaning tree of each character of the stroke index, as breakdown files,
 * and the gaps of the data:
 *
 * - `files`: the breakdown file of each character, by file name
 * - `trees`: the meaning trees in full, for the review page
 * - `gaps`: one row for each gap, `{ type, char, part, detail, chars }`.
 *   `chars` holds the characters of the index that the gap touches. The rows
 *   that touch the most characters come first
 * - `unusedStories`: the characters of the stories file that no tree uses (a
 *   typo)
 * - `readLabels`: the parts whose label decides a split of the tree, though
 *   no tree shows them
 */
function buildMeaningTrees(raw) {
  const src = sourcesOf(raw);
  const files = {};
  const trees = {};
  const rows = new Map();
  const touch = (type, char, part, detail, top) => {
    const key = [type, char, part, detail].join('\u0000');
    if (!rows.has(key)) rows.set(key, { type, char, part, detail, chars: new Set() });
    rows.get(key).chars.add(top);
  };
  for (const [name, file] of Object.entries(raw.index)) {
    const char = file.c;
    const n = src.strokeCount(char) ?? 0;
    const top = {
      c: char,
      s: [...Array(n).keys()],
      l: src.firstSense(char),
      y: src.pinyinOf(char)[0],
      p: file.p ?? [],
    };
    src.simplificationGaps.length = 0;
    const tree = meaningTreeOf(char, top, src);
    const walk = (x) => {
      if (x.c && !x.l) x.hintName = src.hintNameOf(x.c);
      for (const g of x.gaps) touch(g.type, x.c ?? '', g.part ?? '', g.detail ?? '', char);
      (x.parts ?? []).forEach(walk);
    };
    walk(tree);
    for (const g of src.simplificationGaps) touch('simplification', g.char, '', g.detail, char);
    markChanged(tree, char, src.medians);
    trees[char] = tree;
    files[name] = fileOf(tree);
  }
  const gaps = [...rows.values()]
    .map((row) => ({ ...row, chars: [...row.chars].sort() }))
    .sort(
      (a, b) =>
        b.chars.length - a.chars.length ||
        GAP_TYPES.indexOf(a.type) - GAP_TYPES.indexOf(b.type) ||
        (a.char < b.char ? -1 : a.char > b.char ? 1 : 0),
    );
  const unusedStories = Object.keys(src.stories)
    .filter((c) => !src.usedStories.has(c))
    .sort();
  const unusedInOrigin = Object.entries(raw.inOrigin ?? {})
    .flatMap(([c, byParent]) => Object.keys(byParent).map((parent) => `${c} in ${parent}`))
    .filter((key) => !src.usedInOrigin.has(key))
    .sort();
  const unusedForms = Object.entries(raw.byForm ?? {})
    .flatMap(([c, forms]) => Object.keys(forms).map((form) => `${c} as ${form}`))
    .filter((key) => !src.usedForms.has(key))
    .sort();
  return { files, trees, gaps, unusedStories, unusedInOrigin, unusedForms, readLabels: src.readLabels };
}

/** The line of a node that no source settles (REVIEW.md, "The final gate"). */
const UNSOLVED_STORY = 'Not explained: our sources do not settle how this was formed.';

/**
 * The nodes with the line of an unsolved node, though Wiktionary gives their
 * origin: a compound, as "c: parts" (局: 尸 + 句), or a picture or a sign, as
 * "c: picture" (眔). The line is false there: only a stroke match, a label or
 * a reading is missing. A line with `disputed`, a quote of the doubt that the
 * source itself gives, is true.
 */
function falselyUnsolved(raw, chars) {
  const src = { ...sourcesOf(raw), quiet: true };
  return chars
    .filter((c) => raw.stories?.[c] === UNSOLVED_STORY && !raw.disputed?.has(c))
    .map((c) => [c, originOf(c, src)])
    .filter(([, o]) => /^wiktionary/.test(o.source ?? '') && ['compound', 'picture', 'indicative'].includes(o.kind))
    .map(([c, o]) => `${c}: ${o.parts.map((p) => p.c).join(' + ') || o.kind}`)
    .sort();
}

/** What each gap type means, for the head of origin-gaps.md. */
const GAP_MEANINGS = {
  'no strokes': 'A part of the origin matches no strokes. The character is an atom.',
  'too few strokes': 'The parts of the origin hold too few of the strokes. The character is an atom.',
  'no parts': 'Wiktionary gives a compound but names its parts in words, not with "+". The character is an atom.',
  'sound far': 'The sound part shares neither its initial nor its final with the character.',
  'no story': 'Wiktionary and Make Me a Hanzi do not agree on the type, and stories.json has no line. Add one.',
  simplification: 'The "Simplified from" note of Wiktionary does not parse. Its replaced parts show as "Not explained".',
};

/** The text of origin-gaps.md: one row for each gap, the most HSK characters first. */
function originGapsReport(gaps) {
  const cell = (text) => String(text).replace(/\|/g, '\\|').replace(/\n/g, ' ');
  const shown = 12;
  const rows = gaps.map((g) => {
    const more = g.chars.length > shown ? ` +${g.chars.length - shown}` : '';
    return `| ${g.chars.length} | ${g.type} | ${cell(g.char)} | ${cell(g.part)} | ${cell(g.detail)} | ${g.chars.slice(0, shown).join(' ')}${more} |`;
  });
  return [
    '# Origin gaps',
    '',
    '`npm run build:dict` writes this file. Do not edit it.',
    '',
    'Each row is one gap of the origin data. The rows that touch the most HSK',
    'characters come first. No gap fails the build. The gap types:',
    '',
    ...GAP_TYPES.map((type) => `- **${type}**: ${GAP_MEANINGS[type]}`),
    '',
    `Gaps: ${gaps.length}.`,
    '',
    '| HSK characters | Gap | Character | Part | Detail | Characters |',
    '| --- | --- | --- | --- | --- | --- |',
    ...rows,
    '',
  ].join('\n');
}

module.exports = {
  GAP_TYPES,
  UNSOLVED_STORY,
  buildMeaningTrees,
  falselyUnsolved,
  originGapsReport,
  meaningTreeOf,
  originOf,
  parseCompound,
  parseSimplified,
  soundFar,
  sourcesOf,
};
