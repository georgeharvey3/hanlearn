import React, { useState } from 'react';
import { Box, ButtonBase, CircularProgress } from '@mui/material';

import { copy } from '../../copy';
import { BreakdownPart } from '../../services/breakdownService';
import { colors, fonts, partInk } from '../../theme';
import { useBreakdown } from './useBreakdown';
import { AtomDetails, PartDetails } from './BreakdownDetails';

import { CHAR_SIZE } from './size';

/**
 * The width, in the 1024-unit stroke space, of the invisible line around each
 * stroke outline that takes the tap. A thin stroke such as a dot is 40 to 60
 * units wide, and at CHAR_SIZE that is under 10 pixels: too thin for a thumb.
 * The line adds 50 units on each side.
 */
const HIT_WIDTH = 100;

const inkOf = (index: number) => partInk[index % partInk.length];

/** Hanzi Writer draws its strokes upside down in a 1024 box, with the baseline at 900. */
const Strokes: React.FC<{ size: number; children: React.ReactNode }> = ({ size, children }) => (
  <svg viewBox="0 0 1024 1024" width={size} height={size} aria-hidden="true">
    <g transform="translate(0, 900) scale(1, -1)">{children}</g>
  </svg>
);

/**
 * Where the learner is in the breakdown: the indices of the parts tapped on
 * the way down from the top character. An empty path is the whole character.
 */
type Path = number[];

/** The part at the end of `path`, or the top character for an empty path. */
const nodeAt = (top: BreakdownPart, path: Path): BreakdownPart =>
  path.reduce((node, index) => node.p![index], top);

/**
 * The path a tap on `stroke` leads to. The tap goes to the part that holds the
 * stroke at the first step where it leaves `path`: on a faded part, that is a
 * jump to it. A tap inside the focus goes one step down. Null for a stroke in
 * no part, and for a tap on the focus when it does not split.
 */
const pathOfStroke = (top: BreakdownPart, path: Path, stroke: number): Path | null => {
  for (let depth = 0; depth <= path.length; depth++) {
    const node = nodeAt(top, path.slice(0, depth));
    const index = node.p?.findIndex((part) => part.s.includes(stroke)) ?? -1;
    if (index === -1) return null;
    if (depth === path.length || index !== path[depth]) return [...path.slice(0, depth), index];
  }
  return null;
};

/**
 * One character, drawn large and in place, split into the parts of its
 * meaning tree in up to 4 inks (#529, #610). A tap on a part, on the
 * character or on its chip, shows the part card: its label, its pinyin, its
 * role, and the type and the story of its own origin. An atom shows its
 * character whole, with its type and its story.
 *
 * A tapped part that splits shows its own parts in the inks, and the rest of
 * the character fades (#530). A tap on a faded part jumps to it. A part that
 * does not split stays in its ink among the faded rest of the character.
 */
const CharacterBreakdown: React.FC<{ char: string }> = ({ char }) => {
  const [load, retry] = useBreakdown(char);
  const [path, setPath] = useState<Path>([]);
  const note = { fontSize: 13, color: colors.textSecondary };

  if (load.status === 'loading') {
    return <CircularProgress size={14} aria-label={copy.test.componentsLoading(char)} />;
  }
  if (load.status === 'failed') {
    return (
      <Box sx={{ ...note, display: 'flex', alignItems: 'center', gap: 1 }}>
        {copy.test.componentsFailed}
        <ButtonBase
          onClick={retry}
          sx={{ fontFamily: fonts.body, fontSize: 13, fontWeight: 600, color: colors.primaryDark }}
        >
          {copy.test.retry}
        </ButtonBase>
      </Box>
    );
  }

  // A variant shows the parts and the strokes of its standard form.
  const variantNote = load.breakdown.v ? (
    <Box sx={note} data-testid="variant-note">
      {copy.test.variantOf(load.breakdown.v)}
    </Box>
  ) : null;

  if (!load.breakdown.p || load.breakdown.p.length === 0) {
    // An atom of the meaning tree shows its character whole, its type and its story.
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.25 }}>
        {variantNote}
        <Strokes size={CHAR_SIZE}>
          {load.strokes.map((d, stroke) => (
            <path key={stroke} d={d} fill={colors.text} />
          ))}
        </Strokes>
        <AtomDetails char={load.breakdown.v ?? char} strokes={load.strokes} />
      </Box>
    );
  }

  const { strokes } = load;
  // The character that the strokes and the parts belong to: the standard form of a variant.
  const drawn = load.breakdown.v ?? char;
  const top: BreakdownPart = {
    c: drawn,
    s: strokes.map((_, i) => i),
    l: null,
    p: load.breakdown.p,
  };
  const focus = nodeAt(top, path);
  // The level whose parts the chips show: the focus when it splits, or else
  // the part above it, so the chips of its siblings stay.
  const levelPath = focus.p ? path : path.slice(0, -1);
  const level = nodeAt(top, levelPath);
  const parts = level.p!;
  // The index of the focus among the chips, when the focus does not split.
  const leaf = focus.p ? null : path[path.length - 1];
  const lit = (index: number) => leaf === null || leaf === index;

  const partOfStroke = new Map<number, number>();
  parts.forEach((part, index) => part.s.forEach((stroke) => partOfStroke.set(stroke, index)));
  /** The ink of a stroke, or null when it fades. */
  const inkOfStroke = (stroke: number): string | null => {
    const part = partOfStroke.get(stroke);
    if (part !== undefined && lit(part)) return inkOf(part);
    return path.length > 0 ? null : colors.text;
  };
  const tapStroke = (stroke: number) => {
    const next = pathOfStroke(top, path, stroke);
    if (next) setPath(next);
  };

  const parent = path.length > 0 ? nodeAt(top, path.slice(0, -1)) : null;

  return (
    <Box
      data-testid={`breakdown-${char}`}
      sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.25 }}
    >
      {variantNote}
      <Strokes size={CHAR_SIZE}>
        {strokes.map((d, stroke) => (
          <path
            key={stroke}
            data-testid={inkOfStroke(stroke) === null ? 'stroke-faded' : undefined}
            d={d}
            fill={inkOfStroke(stroke) ?? colors.divider}
          />
        ))}
        {/* Two tap layers. The wide halos lie under the exact outlines, so a
            tap on a stroke itself always selects its own part, and a halo
            only takes a tap in the gap between strokes. */}
        {(['halo', 'core'] as const).map((layer) =>
          strokes.map((d, stroke) => {
            if (!pathOfStroke(top, path, stroke) && !partOfStroke.has(stroke)) return null;
            return (
              <path
                key={`${layer}-${stroke}`}
                data-testid={layer === 'halo' ? 'stroke-hit' : undefined}
                d={d}
                fill="transparent"
                stroke={layer === 'halo' ? 'transparent' : 'none'}
                strokeWidth={layer === 'halo' ? HIT_WIDTH : undefined}
                strokeLinejoin="round"
                pointerEvents="all"
                style={{ cursor: 'pointer' }}
                onClick={() => tapStroke(stroke)}
              />
            );
          }),
        )}
      </Strokes>
      <PartDetails
        char={drawn}
        strokes={strokes}
        path={path}
        setPath={setPath}
        levelPath={levelPath}
        level={level}
        leaf={leaf}
        focus={focus}
        parent={parent}
        trail={[top, ...path.map((_, d) => nodeAt(top, path.slice(0, d + 1)))]}
      />
    </Box>
  );
};

export default CharacterBreakdown;
