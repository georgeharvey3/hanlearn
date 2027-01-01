import { copy } from '../copy';

/**
 * The component breakdown of a character: its meaning tree (#610, #613). A
 * part splits only when its own character origin names its parts. Each part
 * carries its role in its parent, a label (#527) and pinyin, and the type and
 * the story of its own origin.
 *
 * `npm run build:dict` writes one file for each HSK character to
 * `/breakdowns/` on Hosting (#528). The file name is the hex code point of
 * the character. A breakdown costs one fetch and no Cloud Function call.
 */

/** The role of a part in the origin of its parent. */
export type PartRole = 'meaning' | 'sound' | 'shape' | 'disputed' | 'empty' | 'unexplained';

/** The type of a character origin, which the type chip shows. */
export type OriginType =
  | 'pictographic'
  | 'ideographic'
  | 'pictophonetic'
  | 'loan'
  | 'contested'
  | 'unclear'
  | 'simplified';

/** One part, as the app reads it. */
export interface BreakdownPart {
  /** The character of the part; null for a piece with no name. */
  c: string | null;
  /** The indices of the strokes of the part, in the strokes of the top character. */
  s: number[];
  /** The label of the part; null when no source has one. */
  l: string | null;
  /**
   * The name of the part in the gloss hint; null when it has none. It is a cue
   * for the strokes, and can be no part of the origin (九 "nine" in 抛), so the
   * breakdown does not show it. Absent when it is the label.
   */
  h?: string | null;
  /** The pinyin. */
  y?: string;
  /** The parts of the part. An atom has none. */
  p?: BreakdownPart[];
  /** The origin of the part itself: its type and its story. */
  o?: Origin;
  /** The role of the part in the origin of its parent. */
  r?: PartRole;
  /** The older form that this part is written for (巳 for 己 in 改). */
  w?: string;
  /** The parent draws the part with other strokes than the part alone (才 in 在). */
  x?: boolean;
}

/**
 * A character of a story that is a part: `s` holds the strokes of that part,
 * which give it the ink of its part.
 */
export interface OriginPart {
  c: string;
  s: number[];
}

/**
 * The origin of a character: its type `k`, and its story `t`, with each
 * character that is a part as an OriginPart.
 */
export interface Origin {
  k?: OriginType;
  t?: (string | OriginPart)[];
}

/** The breakdown of one character. `p` is null when the character does not split. */
export interface Breakdown {
  c: string;
  p: BreakdownPart[] | null;
  /** The origin; absent when the sources have none. */
  o?: Origin;
  /**
   * The standard form, when the character is a variant with no breakdown of
   * its own (爲 of 為). The parts and the strokes are those of the standard form.
   */
  v?: string;
}

/** One part of a breakdown file. See migration/README.md. */
interface FilePart {
  c: string | null;
  s: number[];
  l: string | null;
  h?: string;
  y?: string;
  r?: PartRole;
  k?: OriginType;
  t?: string;
  w?: string;
  x?: boolean;
  p?: FilePart[];
}

/** A breakdown file: `p` is null for an atom. */
interface BreakdownFile {
  c: string;
  p: FilePart[] | null;
  k?: OriginType;
  t?: string;
}

/**
 * The files fetched in this session, and the origin of each named part in
 * them. A failed fetch leaves the map, so the next call tries again.
 */
const files = new Map<string, Promise<Breakdown>>();

// The 404 and Content-Type rules are the ones of fetchFile in sentenceService.ts.
// A change to the SPA rewrite on Hosting changes both.
async function fetchJson<T>(file: string): Promise<T | null> {
  const response = await fetch(file);
  // A missing file gets the app page of the SPA rewrite on Hosting, and a
  // 404 from the dev server. Neither one is an error: there is no file.
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
  const type = response.headers.get('Content-Type') ?? '';
  if (!type.includes('json')) return null;
  return (await response.json()) as T;
}

/**
 * The standard form of each variant that has no breakdown of its own, from
 * the CC-CEDICT glosses (`variants.json` of the build). Fetched once, on the
 * first character with no file. A failed fetch leaves it, so the next call
 * tries again.
 */
let variants: Promise<Record<string, string>> | null = null;
const variantsFile = () => {
  if (!variants) {
    variants = fetchJson<Record<string, string>>('/breakdowns/variants.json').then((v) => v ?? {});
    variants.catch(() => {
      variants = null;
    });
  }
  return variants;
};

/** The origin of a node: its type, and its story with each part character in the strokes of its part. */
const originOf = (node: {
  k?: OriginType;
  t?: string;
  p?: FilePart[] | null;
}): Origin | undefined => {
  const parts = node.p ?? [];
  const origin: Origin = {};
  if (node.k) origin.k = node.k;
  if (node.t) {
    origin.t = Array.from(node.t).reduce<(string | OriginPart)[]>((segments, ch) => {
      const part = parts.find((p) => p.c === ch);
      if (part) segments.push({ c: ch, s: part.s });
      else if (typeof segments[segments.length - 1] === 'string')
        segments[segments.length - 1] += ch;
      else segments.push(ch);
      return segments;
    }, []);
  }
  return Object.keys(origin).length ? origin : undefined;
};

/** The label of a part with no meaning and no sound, or with strokes that no origin explains. */
const ROLE_LABELS: Partial<Record<PartRole, string>> = {
  empty: copy.test.partEmpty,
  unexplained: copy.test.partUnexplained,
};

const toPart = (part: FilePart): BreakdownPart => {
  const origin = originOf(part);
  const label = (part.r && ROLE_LABELS[part.r]) ?? part.l ?? null;
  const hintName = part.l ?? part.h ?? null;
  return {
    c: part.c,
    s: part.s,
    l: label,
    ...(hintName !== label ? { h: hintName } : {}),
    ...(part.y ? { y: part.y } : {}),
    ...(part.p?.length ? { p: part.p.map(toPart) } : {}),
    ...(origin ? { o: origin } : {}),
    ...(part.r ? { r: part.r } : {}),
    ...(part.w ? { w: part.w } : {}),
    ...(part.x ? { x: true } : {}),
  };
};

/**
 * A breakdown file as the app reads it. Each named part inside it is cached
 * too, so the details of a tapped part show its own origin with no fetch.
 */
const toBreakdown = (file: BreakdownFile): Breakdown => {
  const visit = (parts: FilePart[]) => {
    for (const p of parts) {
      if (p.c && !files.has(p.c)) {
        const origin = originOf(p);
        files.set(
          p.c,
          Promise.resolve({
            c: p.c,
            p: p.p?.length ? p.p.map(toPart) : null,
            ...(origin ? { o: origin } : {}),
          }),
        );
      }
      if (p.p) visit(p.p);
    }
  };
  if (file.p) visit(file.p);
  const origin = originOf(file);
  return {
    c: file.c,
    p: file.p?.length ? file.p.map(toPart) : null,
    ...(origin ? { o: origin } : {}),
  };
};

/** The breakdown file of a character, or null when it has none. */
const fetchBreakdown = async (char: string): Promise<Breakdown | null> => {
  const file = await fetchJson<BreakdownFile>(
    `/breakdowns/${char.codePointAt(0)!.toString(16)}.json`,
  );
  return file ? toBreakdown(file) : null;
};

/**
 * The breakdown of a character. A variant with no file of its own takes the
 * breakdown of its standard form, and names that form in `v`.
 */
async function loadBreakdown(char: string): Promise<Breakdown> {
  const own = await fetchBreakdown(char);
  if (own) return own;
  const standard = (await variantsFile())[char];
  if (!standard) return { c: char, p: null };
  return { ...(await breakdownOf(standard)), c: char, v: standard };
}

export function breakdownOf(char: string): Promise<Breakdown> {
  let file = files.get(char);
  if (!file) {
    file = loadBreakdown(char);
    files.set(char, file);
    file.catch(() => files.delete(char));
  }
  return file;
}
