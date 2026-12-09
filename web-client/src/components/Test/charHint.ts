import { DirectionResult } from '../../types/models';
import { Breakdown, BreakdownPart } from '../../services/breakdownService';

/**
 * The aids of one character of a drawn answer (`CM`). See
 * docs/adr/0022-the-character-outline-is-a-reveal.md.
 *
 * `glosses` is the gloss hint: the labels of the bottom parts. `outline` is
 * the outline that the learner asked for, which is a reveal. `strokes` holds
 * the strokes on which the stroke highlight of Hanzi Writer fired. The
 * learner did not ask for the highlight, so it is not a hint.
 */
export interface CharHint {
  glosses: boolean;
  outline: boolean;
  strokes: number[];
}

/**
 * The stroke highlights on one character that grade it `fail`. One highlight
 * can be a wobble, or a stroke check that misjudged a stroke, so it caps the
 * character at `lapse`. Two or more mean that the highlights drew the
 * character. A product rule that we can tune: not an ADR (#631).
 */
export const STROKE_HIGHLIGHTS_TO_FAIL = 2;

export const NO_CHAR_HINT: CharHint = { glosses: false, outline: false, strokes: [] };

/** The best grade a character can still get with these aids. */
export const charCap = (aid: CharHint): DirectionResult => {
  if (aid.outline || aid.strokes.length >= STROKE_HIGHLIGHTS_TO_FAIL) return 'fail';
  if (aid.glosses || aid.strokes.length > 0) return 'lapse';
  return 'pass';
};

const SEVERITY: Record<DirectionResult, number> = { pass: 0, lapse: 1, fail: 2 };

/** The worse of two grades: a word takes the worst grade of its characters. */
export const worseGrade = (a: DirectionResult, b: DirectionResult): DirectionResult =>
  SEVERITY[b] > SEVERITY[a] ? b : a;

/**
 * The labelled bottom parts under `part`, each with its first stroke. A part
 * that splits gives the labels of its own parts, down to the atoms, so a part
 * with no label (𠩺 in 釐) still gives the parts the learner draws. A split
 * part with no label below it gives its own label.
 */
const bottomLabels = (part: BreakdownPart): { label: string; first: number }[] => {
  const below = (part.p ?? []).flatMap(bottomLabels);
  if (below.length > 0) return below;
  return part.l ? [{ label: part.l, first: Math.min(...part.s) }] : [];
};

/**
 * The gloss hint of a character: the label of each bottom part, in stroke
 * order, joined with " + ". No part characters and no pinyin. Null when the
 * character has no labelled parts.
 */
export const glossText = (breakdown: Breakdown): string | null => {
  const labels = (breakdown.p ?? [])
    .flatMap(bottomLabels)
    .sort((a, b) => a.first - b.first)
    .map((part) => part.label);
  return labels.length > 0 ? labels.join(' + ') : null;
};

/** The state the next press of the Hint button reads. */
interface HintStepState {
  writingIndex: number;
  charHints: CharHint[];
  /** The gloss text of a character, once known: null when it has none. */
  loadedGlosses: { index: number; text: string | null } | null;
}

/**
 * The step the next press of the Hint button of a drawn answer gives. A
 * character with no glosses starts at the outline, so that the label never
 * promises a hint the button cannot give. While the glosses load, the step is
 * the glosses: a press waits for them and costs nothing if there are none.
 */
/** A step of the hint of a drawn character. */
export type CharHintStep = 'glosses' | 'outline';

export const nextCharHintStep = (state: HintStepState): CharHintStep => {
  const aid = state.charHints[state.writingIndex];
  if (aid?.glosses || aid?.outline) return 'outline';
  if (state.loadedGlosses?.index === state.writingIndex && state.loadedGlosses.text === null) {
    return 'outline';
  }
  return 'glosses';
};
