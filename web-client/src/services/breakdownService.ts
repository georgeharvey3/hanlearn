import { copy } from '../copy';
import { readsMeaningTrees, turnOnMeaningTrees } from './meaningTreeSource.prototype';

/**
 * The component breakdown of a character: its parts, the strokes of each
 * part, a label (#527), and the origin of the character (#569).
 *
 * `npm run build:dict` writes one file for each HSK character to
 * `/breakdowns/` on Hosting (#528). The file name is the hex code point of
 * the character. A breakdown costs one fetch and no Cloud Function call.
 */

/** One part, as the build writes it. See migration/README.md. */
export interface BreakdownPart {
  /** The character of the part; null for a piece with no name of its own. */
  c: string | null;
  /** The indices of the strokes of the part, in the strokes of the top character. */
  s: number[];
  /** The label of the part; null when no source has one. */
  l: string | null;
  /** The pinyin. */
  y?: string;
  /** The parts of the part. */
  p?: BreakdownPart[];
  /** PROTOTYPE: the type of the part's own etymology, and its story. */
  o?: Origin;
  /** PROTOTYPE (#610): the role of the part in the meaning tree of its parent. */
  r?: 'meaning' | 'sound' | 'shape' | 'empty' | 'unexplained';
  /** PROTOTYPE (#610): the older form that this part is written for (巳 for 己 in 改). */
  w?: string;
  /** PROTOTYPE (#610): the parent draws the part with other strokes (才 in 在). */
  x?: boolean;
}

/**
 * A character of an origin that is a part of the breakdown: `s` holds the
 * strokes of that part, which give it the ink of its part.
 */
export interface OriginPart {
  c: string;
  s: number[];
}

/**
 * The origin of a character (#569), from its Make Me a Hanzi etymology. A
 * story origin gives `t`: the text, with each character that is a part as an
 * OriginPart. A meaning-and-sound origin gives `m` (the meaning part, with its
 * gloss) or `n` (the sound part, with its pinyin), or both. A side with no
 * `s` matches no part, and shows in plain text.
 */
export interface Origin {
  t?: (string | OriginPart)[];
  m?: { c: string; l?: string; s?: number[] };
  n?: { c: string; y?: string; s?: number[] };
  /** PROTOTYPE: the etymology type of Make Me a Hanzi. */
  k?: 'pictographic' | 'ideographic' | 'pictophonetic' | 'loan' | 'contested' | 'unclear';
}

/** The breakdown of one character. `p` is null when the character does not split. */
export interface Breakdown {
  c: string;
  p: BreakdownPart[] | null;
  /** The origin; absent when the source has none. */
  o?: Origin;
  /**
   * The standard form, when the character is a variant with no breakdown of
   * its own (爲 of 為). The parts and the strokes are those of the standard form.
   */
  v?: string;
}

/**
 * The files fetched in this session. A failed fetch leaves the map, so the
 * next call tries again.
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

/** The breakdown file of a character, or null when it has none. */
const fetchBreakdown = (char: string) =>
  fetchJson<Breakdown>(`/breakdowns/${char.codePointAt(0)!.toString(16)}.json`);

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

/* ------------------------------------------------------------------ */
/* PROTOTYPE (meaning tree, #610): /dev/breakdown reads the files of   */
/* `node migration/meaningTree.prototype.js` in place of the breakdown */
/* files, converted to the same shape, so variant A draws them as is.  */
/* ------------------------------------------------------------------ */

type MeaningRole = 'meaning' | 'sound' | 'empty' | 'unexplained' | 'shape';

interface MeaningNode {
  c: string | null;
  s: number[];
  l?: string | null;
  y?: string;
  role?: MeaningRole | null;
  kind: string;
  story?: string;
  parts?: MeaningNode[];
  writtenFor?: string;
  phonetic?: boolean;
  fusedFrom?: string;
  changed?: boolean;
}

/** PROTOTYPE: read the meaning tree files from now on. */
export function readMeaningTrees() {
  if (turnOnMeaningTrees()) files.clear();
}

const KIND_TO_TYPE: Record<string, Origin['k']> = {
  picture: 'pictographic',
  indicative: 'ideographic',
  loan: 'loan',
  contested: 'contested',
  unclear: 'unclear',
};

/** The origin of one meaning tree node, in the shape that variant A reads. */
const originOfNode = (node: MeaningNode): Origin | undefined => {
  const parts = node.parts ?? [];
  const meaning = parts.find((p) => p.role === 'meaning' && p.c);
  const sound = parts.find((p) => p.role === 'sound' && p.c);
  // A fused part keeps the type of its origin: 共 is an ideogrammic compound,
  // though its modern form no longer shows the parts.
  const kind = node.kind === 'fused' && node.fusedFrom ? node.fusedFrom : node.kind;
  let k = KIND_TO_TYPE[kind];
  if (kind === 'compound') k = sound || node.phonetic ? 'pictophonetic' : 'ideographic';
  const origin: Origin = {};
  if (k) origin.k = k;
  if (k === 'pictophonetic') {
    if (meaning) origin.m = { c: meaning.c!, l: meaning.l ?? undefined, s: meaning.s };
    if (sound) origin.n = { c: sound.c!, y: sound.y, s: sound.s };
  }
  const story = node.story?.replace(/^⟨wikt⟩\s*/, '');
  if (story) {
    // Each character of the story that is a part takes the strokes of that part.
    origin.t = Array.from(story).map((ch) => {
      const part = parts.find((p) => p.c === ch);
      return part ? { c: ch, s: part.s } : ch;
    });
  }
  return Object.keys(origin).length ? origin : undefined;
};

const EMPTY_LABELS: Partial<Record<MeaningRole, string>> = {
  empty: copy.test.protoMeaning.role.empty,
  unexplained: copy.test.protoMeaning.role.unexplained,
};

const toPart = (node: MeaningNode): BreakdownPart => ({
  c: node.c,
  s: node.s,
  l: EMPTY_LABELS[node.role ?? 'meaning'] ?? node.l ?? null,
  ...(node.y ? { y: node.y } : {}),
  ...(node.parts?.length ? { p: node.parts.map(toPart) } : {}),
  ...(originOfNode(node) ? { o: originOfNode(node) } : {}),
  ...(node.role ? { r: node.role } : {}),
  ...(node.writtenFor ? { w: node.writtenFor } : {}),
  ...(node.changed ? { x: true } : {}),
});

/** A meaning tree as a breakdown file. Each named part inside it is cached too, for its own origin. */
const toBreakdown = (node: MeaningNode): Breakdown => {
  const visit = (n: MeaningNode) => {
    for (const p of n.parts ?? []) {
      if (p.c && !files.has(p.c)) {
        files.set(
          p.c,
          Promise.resolve({
            c: p.c,
            p: p.parts?.length ? p.parts.map(toPart) : null,
            o: originOfNode(p),
          }),
        );
      }
      visit(p);
    }
  };
  visit(node);
  return {
    c: node.c!,
    p: node.parts?.length ? node.parts.map(toPart) : null,
    o: originOfNode(node),
  };
};

async function fetchMeaningTree(char: string): Promise<Breakdown | null> {
  const name = char.codePointAt(0)!.toString(16);
  const response = await fetch(`/meaning-tree/${name}.json`);
  const type = response.headers.get('Content-Type') ?? '';
  if (!response.ok || !type.includes('json')) return null;
  return toBreakdown((await response.json()) as MeaningNode);
}

/**
 * The breakdown of a character. A variant with no file of its own takes the
 * breakdown of its standard form, and names that form in `v`.
 */
async function loadBreakdown(char: string): Promise<Breakdown> {
  const own = await (readsMeaningTrees() ? fetchMeaningTree(char) : fetchBreakdown(char));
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
