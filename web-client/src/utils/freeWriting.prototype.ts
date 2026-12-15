/**
 * PROTOTYPE (#660), throwaway. The grade of a free drawing: the order-free
 * ranking, the top-N recognition rule and the stroke faults. It sits beside
 * utils/handwriting.ts, where the real module of #660 will go.
 */
import { DirectionResult } from '../types/models';
import {
  GAP_COST,
  MAX_STROKE_GAP,
  POINTS,
  PreparedTemplate,
  REVERSE_COST,
  Stroke,
  normalise,
} from './handwriting';

export type StrokeFault =
  | 'order'
  | 'direction'
  | 'missing'
  | 'extra'
  | 'unrecognised'
  | 'lookalike';

/** The rules, tunable live from the prototype screen. */
export const RULES = {
  /** The target is recognised when it is in the top N of the order-free ranking. */
  recognisedTop: 8,
  /**
   * A template stroke shorter than this (in the unit box) has no direction
   * fault. Dots measure 0.15-0.21 and short ticks up to ~0.29.
   */
  minDirectionLength: 0.3,
  /**
   * NOT IN #660, off at 0. When another character ranks first with a distance
   * under this ratio of the target's distance, the drawing is that character.
   */
  lookalikeRatio: 0,
};

export interface Pair {
  drawn: number;
  target: number;
  cost: number;
  reversed: boolean;
}

export interface Candidate {
  char: string;
  distance: number;
}

export interface CharGrade {
  matcherGrade: DirectionResult;
  faults: StrokeFault[];
  recognised: boolean;
  rank: number | null;
  distance: number | null;
  top: Candidate[];
  /** Every pair of the cheapest pairing, before the GAP_COST ceiling. */
  allPairs: Pair[];
  /** The drawn strokes with a fault, by drawn index. */
  drawnFaults: Record<number, StrokeFault[]>;
  /** The target strokes with a fault (`missing`), by target index. */
  targetFaults: Record<number, StrokeFault[]>;
  /** For an `order` fault: the place of the drawn stroke in the true order. */
  truePlace: Record<number, number>;
  lookalike?: string;
  ms: number;
}

/** The cost of drawn stroke i against template stroke j, and whether it matched in reverse. */
function strokeCost(a: Float64Array, i: number, b: Float64Array, j: number): [number, boolean] {
  const ai = i * POINTS * 2;
  const bj = j * POINTS * 2;
  let forward = 0;
  let backward = 0;
  for (let p = 0; p < POINTS; p++) {
    const ax = a[ai + p * 2];
    const ay = a[ai + p * 2 + 1];
    const fx = ax - b[bj + p * 2];
    const fy = ay - b[bj + p * 2 + 1];
    forward += Math.sqrt(fx * fx + fy * fy);
    const q = POINTS - 1 - p;
    const bx = ax - b[bj + q * 2];
    const by = ay - b[bj + q * 2 + 1];
    backward += Math.sqrt(bx * bx + by * by);
  }
  const back = backward + REVERSE_COST * POINTS;
  return back < forward ? [back / POINTS, true] : [forward / POINTS, false];
}

/** The Hungarian method, rows <= cols. Returns the column of each row. */
function hungarian(rows: number, cols: number, cost: (i: number, j: number) => number): Int32Array {
  const INF = 1e18;
  const u = new Float64Array(rows + 1);
  const v = new Float64Array(cols + 1);
  const p = new Int32Array(cols + 1);
  const way = new Int32Array(cols + 1);
  const minv = new Float64Array(cols + 1);
  const used = new Uint8Array(cols + 1);
  for (let i = 1; i <= rows; i++) {
    p[0] = i;
    let j0 = 0;
    minv.fill(INF);
    used.fill(0);
    do {
      used[j0] = 1;
      const i0 = p[j0];
      let delta = INF;
      let j1 = 0;
      for (let j = 1; j <= cols; j++) {
        if (used[j]) continue;
        const cur = cost(i0 - 1, j - 1) - u[i0] - v[j];
        if (cur < minv[j]) {
          minv[j] = cur;
          way[j] = j0;
        }
        if (minv[j] < delta) {
          delta = minv[j];
          j1 = j;
        }
      }
      for (let j = 0; j <= cols; j++) {
        if (used[j]) {
          u[p[j]] += delta;
          v[j] -= delta;
        } else minv[j] -= delta;
      }
      j0 = j1;
    } while (p[j0] !== 0);
    do {
      const j1 = way[j0];
      p[j0] = p[j1];
      j0 = j1;
    } while (j0);
  }
  const colOfRow = new Int32Array(rows).fill(-1);
  for (let j = 1; j <= cols; j++) if (p[j]) colOfRow[p[j] - 1] = j - 1;
  return colOfRow;
}

function centroids(points: Float64Array, count: number): Float64Array {
  const c = new Float64Array(count * 2);
  for (let s = 0; s < count; s++) {
    let x = 0;
    let y = 0;
    const o = s * POINTS * 2;
    for (let p = 0; p < POINTS; p++) {
      x += points[o + p * 2];
      y += points[o + p * 2 + 1];
    }
    c[s * 2] = x / POINTS;
    c[s * 2 + 1] = y / POINTS;
  }
  return c;
}

/** A lower bound of the order-free total: a mean point distance is at least the centroid distance. */
function centroidBound(dc: Float64Array, n: number, tc: Float64Array, m: number): number {
  let rows = 0;
  let cols = 0;
  const colMin = new Float64Array(m).fill(GAP_COST);
  for (let i = 0; i < n; i++) {
    let rowMin = GAP_COST;
    for (let j = 0; j < m; j++) {
      const dx = dc[i * 2] - tc[j * 2];
      const dy = dc[i * 2 + 1] - tc[j * 2 + 1];
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < rowMin) rowMin = d;
      if (d < colMin[j]) colMin[j] = d;
    }
    rows += rowMin;
  }
  for (let j = 0; j < m; j++) cols += colMin[j];
  return Math.max(rows, cols);
}

/**
 * The order-free distance (#660): the cheapest one-to-one pairing of drawn
 * strokes to template strokes, with `strokeCost`. A stroke without a pair
 * costs GAP_COST, so a pair never costs more than two gaps. The total is
 * divided by the larger stroke count, as `distance` of the pad does.
 */
function orderFree(
  drawn: Float64Array,
  n: number,
  points: Float64Array,
  m: number,
  cutoff: number,
): { distance: number; pairs: Pair[] } | null {
  const costs = new Float64Array(n * m);
  const reversed = new Uint8Array(n * m);
  let bound = 0;
  for (let i = 0; i < n; i++) {
    let rowMin = GAP_COST;
    for (let j = 0; j < m; j++) {
      const [c, r] = strokeCost(drawn, i, points, j);
      costs[i * m + j] = c;
      reversed[i * m + j] = r ? 1 : 0;
      if (c < rowMin) rowMin = c;
    }
    bound += rowMin;
    if (bound / Math.max(n, m) >= cutoff) return null;
  }
  const cost = (i: number, j: number) => Math.min(costs[i * m + j], 2 * GAP_COST);
  const pairs: [number, number][] = [];
  if (n <= m) {
    const col = hungarian(n, m, cost);
    for (let i = 0; i < n; i++) pairs.push([i, col[i]]);
  } else {
    const col = hungarian(m, n, (j, i) => cost(i, j));
    for (let j = 0; j < m; j++) pairs.push([col[j], j]);
  }
  let total = Math.abs(n - m) * GAP_COST;
  for (const [i, j] of pairs) total += cost(i, j);
  return {
    distance: total / Math.max(n, m),
    pairs: pairs
      .sort((a, b) => a[0] - b[0])
      .map(([i, j]) => ({
        drawn: i,
        target: j,
        cost: costs[i * m + j],
        reversed: !!reversed[i * m + j],
      })),
  };
}

const centroidCache = new WeakMap<PreparedTemplate, Float64Array>();
const centroidsOf = (t: PreparedTemplate) => {
  let c = centroidCache.get(t);
  if (!c) {
    c = centroids(t.points, t.strokeCount);
    centroidCache.set(t, c);
  }
  return c;
};

function strokeLength(points: Float64Array, j: number): number {
  let length = 0;
  const o = j * POINTS * 2;
  for (let p = 1; p < POINTS; p++) {
    length += Math.hypot(
      points[o + p * 2] - points[o + p * 2 - 2],
      points[o + p * 2 + 1] - points[o + p * 2 - 1],
    );
  }
  return length;
}

/** The positions of a longest increasing run of `seq`: the strokes in the right order. */
function inOrder(seq: number[]): Set<number> {
  const length = seq.map(() => 1);
  const prev = seq.map(() => -1);
  for (let i = 0; i < seq.length; i++) {
    for (let k = 0; k < i; k++) {
      if (seq[k] < seq[i] && length[k] + 1 > length[i]) {
        length[i] = length[k] + 1;
        prev[i] = k;
      }
    }
  }
  let best = -1;
  for (let i = 0; i < seq.length; i++) if (best < 0 || length[i] > length[best]) best = i;
  const keep = new Set<number>();
  while (best >= 0) {
    keep.add(best);
    best = prev[best];
  }
  return keep;
}

/** The grade of the matcher for one drawn character. */
export function gradeDrawing(
  strokes: Stroke[],
  target: string,
  templates: PreparedTemplate[],
): CharGrade {
  const started = performance.now();
  const drawnStrokes = strokes.filter((s) => s.length > 0);
  const n = drawnStrokes.length;
  const empty = {
    allPairs: [],
    drawnFaults: {},
    targetFaults: {},
    truePlace: {},
  };
  const own = templates.find((t) => t.char === target);
  if (n === 0 || !own) {
    return {
      ...empty,
      matcherGrade: 'fail',
      faults: ['unrecognised'],
      recognised: false,
      rank: null,
      distance: null,
      top: [],
      ms: 0,
    };
  }
  const drawn = normalise(drawnStrokes);
  const dc = centroids(drawn, n);
  const mine = orderFree(drawn, n, own.points, own.strokeCount, Infinity)!;

  // Rank every template against the drawing. Keep the best few, and count
  // the templates closer than the target.
  const keep = Math.max(RULES.recognisedTop, 8);
  const found: Candidate[] = [];
  let closer = 0;
  for (const t of templates) {
    if (t === own) continue;
    const m = t.strokeCount;
    if (Math.abs(m - n) > MAX_STROKE_GAP) continue;
    const worst = found.length < keep ? Infinity : found[found.length - 1].distance;
    const cutoff = Math.max(worst, mine.distance);
    if (centroidBound(dc, n, centroidsOf(t), m) / Math.max(n, m) >= cutoff) continue;
    const r = orderFree(drawn, n, t.points, m, cutoff);
    if (!r) continue;
    if (r.distance < mine.distance) closer++;
    if (r.distance >= worst) continue;
    let at = found.length;
    while (at > 0 && found[at - 1].distance > r.distance) at--;
    found.splice(at, 0, { char: t.char, distance: r.distance });
    if (found.length > keep) found.pop();
  }
  const rank = closer + 1;
  const top = [...found];
  let at = top.length;
  while (at > 0 && top[at - 1].distance > mine.distance) at--;
  top.splice(at, 0, { char: target, distance: mine.distance });
  top.length = Math.min(top.length, keep);

  const base = { ...empty, rank, distance: mine.distance, top, allPairs: mine.pairs };
  const ms = () => performance.now() - started;
  if (rank > RULES.recognisedTop) {
    return { ...base, matcherGrade: 'fail', faults: ['unrecognised'], recognised: false, ms: ms() };
  }
  const first = top[0];
  if (
    RULES.lookalikeRatio > 0 &&
    first.char !== target &&
    first.distance < RULES.lookalikeRatio * mine.distance
  ) {
    return {
      ...base,
      matcherGrade: 'fail',
      faults: ['lookalike'],
      recognised: true,
      lookalike: first.char,
      ms: ms(),
    };
  }

  // The faults, from the pairing with the target. A pair over GAP_COST is no pair.
  const pairs = mine.pairs.filter((p) => p.cost <= GAP_COST);
  const drawnFaults: Record<number, StrokeFault[]> = {};
  const targetFaults: Record<number, StrokeFault[]> = {};
  const truePlace: Record<number, number> = {};
  const faults = new Set<StrokeFault>();
  const mark = (into: Record<number, StrokeFault[]>, k: number, f: StrokeFault) => {
    faults.add(f);
    (into[k] ||= []).push(f);
  };
  const ordered = inOrder(pairs.map((p) => p.target));
  pairs.forEach((p, k) => {
    if (ordered.has(k)) return;
    mark(drawnFaults, p.drawn, 'order');
    truePlace[p.drawn] = p.target + 1;
  });
  for (const p of pairs) {
    if (p.reversed && strokeLength(own.points, p.target) >= RULES.minDirectionLength) {
      mark(drawnFaults, p.drawn, 'direction');
    }
  }
  const pairedTarget = new Set(pairs.map((p) => p.target));
  const pairedDrawn = new Set(pairs.map((p) => p.drawn));
  for (let j = 0; j < own.strokeCount; j++)
    if (!pairedTarget.has(j)) mark(targetFaults, j, 'missing');
  for (let i = 0; i < n; i++) if (!pairedDrawn.has(i)) mark(drawnFaults, i, 'extra');

  const list = (['order', 'direction', 'missing', 'extra'] as StrokeFault[]).filter((f) =>
    faults.has(f),
  );
  return {
    ...base,
    matcherGrade: list.length > 0 ? 'lapse' : 'pass',
    faults: list,
    recognised: true,
    drawnFaults,
    targetFaults,
    truePlace,
    ms: ms(),
  };
}

/** The strokes of the log: 8 points a stroke, bytes of a 256 box, Base64. */
export function encodeStrokes(strokes: Stroke[], box: number): string {
  const bytes: number[] = [];
  const kept = strokes.filter((s) => s.length > 0);
  for (const stroke of kept) {
    const flat = normalisePoints(stroke);
    for (const [x, y] of flat) {
      bytes.push(clampByte((x / box) * 256), clampByte((y / box) * 256));
    }
  }
  return btoa(String.fromCharCode(kept.length, ...bytes));
}

const clampByte = (v: number) => Math.max(0, Math.min(255, Math.round(v)));

/** The points of one stroke, POINTS of them, evenly spaced (as the pad resamples). */
function normalisePoints(stroke: Stroke): [number, number][] {
  const lengths = [0];
  for (let i = 1; i < stroke.length; i++) {
    lengths.push(
      lengths[i - 1] + Math.hypot(stroke[i][0] - stroke[i - 1][0], stroke[i][1] - stroke[i - 1][1]),
    );
  }
  const total = lengths[lengths.length - 1];
  const out: [number, number][] = [];
  let seg = 1;
  for (let p = 0; p < POINTS; p++) {
    if (total === 0 || stroke.length === 1) {
      out.push([stroke[0][0], stroke[0][1]]);
      continue;
    }
    const at = (total * p) / (POINTS - 1);
    while (seg < stroke.length - 1 && lengths[seg] < at) seg++;
    const span = lengths[seg] - lengths[seg - 1];
    const t = span === 0 ? 0 : (at - lengths[seg - 1]) / span;
    out.push([
      stroke[seg - 1][0] + (stroke[seg][0] - stroke[seg - 1][0]) * t,
      stroke[seg - 1][1] + (stroke[seg][1] - stroke[seg - 1][1]) * t,
    ]);
  }
  return out;
}
