/**
 * Everything under the big character of the breakdown (#610, #613): the chip
 * of each part with its role under it, and the part card of the tapped part:
 * its label, its pinyin, the type of its own origin and its story.
 *
 * The origin of the character shows only while no part is tapped. A tapped
 * part shows its own origin, from the breakdown file that holds it. A host
 * with the focus context (BreakdownFocus.tsx) draws the card in its header.
 */
import React, { useEffect, useState } from 'react';
import { Box, ButtonBase, Tooltip } from '@mui/material';

import { copy } from '../../copy';
import { BreakdownPart, Origin, breakdownOf } from '../../services/breakdownService';
import { colors, fonts, partInk } from '../../theme';
import ReportPartButton from './ReportPartButton';
import { hasFont, useFocusHost } from './BreakdownFocus';
import { formatPinyin } from '../../utils/pinyinMarks';

const inkOf = (index: number) => partInk[index % partInk.length];

type Path = number[];

export interface DetailsProps {
  char: string;
  strokes: string[];
  path: Path;
  setPath: (path: Path) => void;
  levelPath: Path;
  /** The node whose parts show. */
  level: BreakdownPart;
  /** The tapped part, or null. */
  leaf: number | null;
  focus: BreakdownPart;
  /** The part above the focus, or null at the top. */
  parent: BreakdownPart | null;
  /** The node at each step of the path, the top first. */
  trail: BreakdownPart[];
}

/** The origin of a character, from its breakdown file. */
const useOrigin = (c: string | null): Origin | undefined => {
  const [origin, setOrigin] = useState<Origin | undefined>();
  useEffect(() => {
    setOrigin(undefined);
    if (!c) return undefined;
    let cancelled = false;
    breakdownOf(c)
      .then((b) => !cancelled && setOrigin(b.o))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [c]);
  return origin;
};

/**
 * The side forms of the radicals, each with its full character: shapes that
 * differ from the character standing alone. A shape the same as a standalone
 * character (王 in 玩, 贝 in 财) is not here. 阝 is 阜 on the left and 邑 on
 * the right, so it has no entry: sideFormOf reads its place.
 */
const SIDE_FORMS: Record<string, string> = Object.fromEntries(
  (
    [
      ['氵⺡氺⺢', '水'],
      ['亻⺅𠆢', '人'],
      ['扌龵⺘', '手'],
      ['忄㣺⺗', '心'],
      ['讠訁⻈', '言'],
      ['钅釒', '金'],
      ['饣飠𩙿', '食'],
      ['纟糹', '糸'],
      ['艹⺾⺿⻀', '艸'],
      ['辶⻌⻍⻎', '辵'],
      ['刂⺉', '刀'],
      ['犭⺨', '犬'],
      ['礻⺬⺭', '示'],
      ['衤⻂', '衣'],
      ['灬⺣', '火'],
      ['攵', '攴'],
      ['罒', '网'],
      ['爫⺤', '爪'],
      ['丬', '爿'],
      ['𧾷⻊', '足'],
      ['覀', '襾'],
      ['牜', '牛'],
      ['𤣩', '玉'],
      ['⺮𥫗', '竹'],
      ['𦍌⺶⺷', '羊'],
      ['镸', '長'],
      ['㔾', '卩'],
      ['歺', '歹'],
      ['⺼', '肉'],
      ['⻗', '雨'],
      ['⺌⺍', '小'],
      ['⺊', '卜'],
      ['⻖', '阜'],
      ['⻏', '邑'],
      // Unihan files these under their radical with no extra strokes (kRSUnicode R.0).
      ['𤴔𤴓', '疋'],
      ['𧘇', '衣'],
      ['龰𣥂', '止'],
      ['𱼀', '肉'],
      ['耂', '老'],
      ['肀', '聿'],
      ['彑', '彐'],
    ] as const
  ).flatMap(([forms, full]) => Array.from(forms).map((form) => [form, full])),
);

/** The mean x of the points of some strokes, in the 1024 box. */
const meanX = (strokes: string[], indices: number[]) => {
  const xs = indices.flatMap((i) =>
    Array.from(strokes[i]?.matchAll(/(-?[\d.]+)[ ,](-?[\d.]+)/g) ?? [], (m) => Number(m[1])),
  );
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 512;
};

/** The full character of a side form, or null when the part is not one. */
const sideFormOf = (part: BreakdownPart | undefined, strokes?: string[]): string | null => {
  if (!part?.c) return null;
  if (part.c === '阝') return strokes && meanX(strokes, part.s) > 512 ? '邑' : '阜';
  return SIDE_FORMS[part.c] ?? null;
};

const chipSx = {
  display: 'inline-block',
  cursor: 'help',
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: 0.3,
  px: 1,
  py: 0.25,
  borderRadius: 8,
  bgcolor: colors.paper,
  border: `1px solid ${colors.borderStrong}`,
  color: colors.textSecondary,
  whiteSpace: 'nowrap',
} as const;

const OneChip: React.FC<{ type: { label: string; explain: string } }> = ({ type }) => (
  <Tooltip title={type.explain} arrow enterTouchDelay={0} leaveTouchDelay={4000}>
    <Box component="span" tabIndex={0} sx={chipSx}>
      {type.label}
    </Box>
  </Tooltip>
);

/**
 * The chips of a character or part: its etymology type (or Stroke for a part
 * of one stroke), and Radical when it is one. A tap or a hover explains each.
 */
export const TypeChip: React.FC<{
  origin?: Origin;
  part?: BreakdownPart;
  /** The stroke outlines of the top character, to place a 阝. */
  strokes?: string[];
}> = ({ origin, part, strokes }) => {
  const k = origin?.k ?? (part && !part.p && part.s.length === 1 ? 'stroke' : undefined);
  const full = sideFormOf(part, strokes);
  if (!k && !full) return null;
  return (
    <Box
      component="span"
      sx={{ display: 'inline-flex', gap: 0.5, alignSelf: 'center', flexWrap: 'wrap' }}
    >
      {k && <OneChip type={copy.test.originType[k]} />}
      {full && (
        <OneChip
          type={{
            label: copy.test.radicalOf(full),
            explain: copy.test.radicalExplain(full),
          }}
        />
      )}
    </Box>
  );
};

/** A story origin as text, each part character in the ink of its part. */
export const Story: React.FC<{ origin?: Origin; parts?: BreakdownPart[]; sx?: object }> = ({
  origin,
  parts = [],
  sx,
}) => {
  if (!origin?.t) return null;
  return (
    <Box
      data-testid="origin"
      sx={{ fontSize: 14, color: colors.text, textAlign: 'center', maxWidth: 340, ...sx }}
    >
      <Box component="span" sx={{ fontWeight: 600, color: colors.textSecondary, mr: 1 }}>
        {copy.test.origin}
      </Box>
      {origin.t.map((seg, i) => {
        if (typeof seg === 'string') return <span key={i}>{seg}</span>;
        const index = parts.findIndex((p) => p.c === seg.c);
        return (
          <Box
            key={i}
            component="span"
            lang="zh"
            data-testid={index === -1 ? undefined : 'origin-part'}
            sx={{ color: index === -1 ? colors.text : inkOf(index), fontWeight: 700 }}
          >
            {seg.c}
          </Box>
        );
      })}
    </Box>
  );
};

const PartGlyph: React.FC<{
  part: BreakdownPart;
  strokes: string[];
  ink: string;
  size: number;
}> = ({ part, strokes, ink, size }) => (
  <svg viewBox="0 0 1024 1024" width={size} height={size} aria-hidden="true">
    <g transform="translate(0, 900) scale(1, -1)">
      {part.s.map((s) => (
        <path key={s} d={strokes[s]} fill={ink} />
      ))}
    </g>
  </svg>
);

const Chip: React.FC<{
  part: BreakdownPart;
  index: number;
  strokes: string[];
  pressed: boolean;
  onClick: () => void;
}> = ({ part, index, strokes, pressed, onClick }) => (
  <ButtonBase
    aria-label={part.c ?? copy.test.noPartName}
    aria-pressed={pressed}
    onClick={onClick}
    sx={{
      width: 44,
      height: 44,
      borderRadius: 1,
      border: `2px solid ${pressed ? inkOf(index) : colors.divider}`,
      bgcolor: colors.card,
    }}
  >
    <PartGlyph part={part} strokes={strokes} ink={inkOf(index)} size={32} />
  </ButtonBase>
);

const linkSx = { fontFamily: fonts.body, fontSize: 13, fontWeight: 600, color: colors.primaryDark };

const BackLinks: React.FC<DetailsProps> = ({ path, setPath, parent }) =>
  parent ? (
    <Box sx={{ display: 'flex', gap: 2 }}>
      <ButtonBase onClick={() => setPath(path.slice(0, -1))} sx={linkSx}>
        {copy.test.backTo(parent.c ?? copy.test.noPartName)}
      </ButtonBase>
      {path.length > 1 && (
        <ButtonBase onClick={() => setPath([])} sx={linkSx}>
          {copy.test.startAgain}
        </ButtonBase>
      )}
    </Box>
  ) : null;

const Report: React.FC<DetailsProps> = ({ char, path, parent, focus }) =>
  parent ? (
    <ReportPartButton
      key={path.join('.')}
      report={{ char, parent: parent.c ?? char, part: focus.c, strokes: focus.s, label: focus.l }}
    />
  ) : null;

const LabelPinyin: React.FC<{ part: BreakdownPart; size?: number }> = ({ part, size = 15 }) => (
  <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, fontSize: size }}>
    <Box sx={{ fontWeight: 600, color: part.l ? colors.text : colors.textSecondary }}>
      {part.l ?? copy.test.noPartName}
    </Box>
    {part.y && (
      <Box lang="zh-Latn" sx={{ color: colors.primaryDark, fontWeight: 600 }}>
        {formatPinyin(part.y)}
      </Box>
    )}
  </Box>
);

/** The tag under a chip: the role of the part in the origin of its parent. */
const chipRole = (part: BreakdownPart): string | null => {
  if (part.r === 'meaning') return copy.test.roleMeaning;
  if (part.r === 'sound') return copy.test.roleSound;
  if (part.r === 'shape') return copy.test.roleShape;
  if (part.r === 'disputed') return copy.test.roleDisputed;
  if (part.r === 'empty') return copy.test.roleEmpty;
  return null;
};

/** The text of the part card: the part, its type, its story and the report. */
const FocusText: React.FC<{
  props: DetailsProps;
  origin?: Origin;
  ink: string;
  partsOfLevel: BreakdownPart[];
  /** False when the host draws the type chip in its corner. */
  chip?: boolean;
}> = ({ props, origin, ink, partsOfLevel, chip = true }) => {
  const { strokes, focus, parent } = props;
  if (!parent) {
    // The top character: its type and its story.
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 0.5 }}>
        {chip && <TypeChip origin={origin} part={focus} strokes={strokes} />}
        <Story
          origin={origin}
          parts={partsOfLevel}
          sx={{ textAlign: 'left', fontSize: 13, color: colors.textSecondary }}
        />
      </Box>
    );
  }
  return (
    <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
      <Box lang="zh" sx={{ fontSize: 34, lineHeight: 1, color: ink, fontWeight: 700 }}>
        {hasFont(focus.c) ? (
          focus.c
        ) : (
          <PartGlyph part={focus} strokes={strokes} ink={ink} size={34} />
        )}
      </Box>
      <Box
        data-testid="part-line"
        sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, minWidth: 0 }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <LabelPinyin part={focus} />
          {chip && <TypeChip origin={origin} part={focus} strokes={strokes} />}
        </Box>
        {focus.x && focus.c && (
          <Box lang="zh" sx={{ fontSize: 13, color: colors.textSecondary }}>
            {copy.test.changedForm(focus.c)}
          </Box>
        )}
        {focus.w && (
          <Box lang="zh" sx={{ fontSize: 13, color: colors.textSecondary }}>
            {copy.test.writtenFor(focus.w)}
          </Box>
        )}
        {origin?.t && (
          <Story
            origin={origin}
            sx={{ textAlign: 'left', fontSize: 13, color: colors.textSecondary }}
          />
        )}
        <Box sx={{ ml: -1 }}>
          <Report {...props} />
        </Box>
      </Box>
    </Box>
  );
};

/** The chips of the parts and the part card. */
export const PartDetails: React.FC<DetailsProps> = (props) => {
  const { strokes, path, setPath, levelPath, level, leaf, focus, parent, trail } = props;
  const host = useFocusHost();
  const focusOrigin = useOrigin(parent ? focus.c : props.char) ?? (parent ? focus.o : undefined);
  const parts = level.p!;
  // The tapped part's index among the chips, for its ink. A part that splits
  // is the level itself: its ink is the one it had one level up.
  const focusInk = leaf !== null ? inkOf(leaf) : inkOf(path[path.length - 1] ?? 0);
  // The top character's story inks its parts: those of the top level.
  const topParts = trail[0].p ?? parts;

  const pathKey = path.join('.');
  useEffect(() => {
    if (!host) return undefined;
    host({
      path,
      setPath,
      trail,
      focus,
      strokes,
      ink: focusInk,
      origin: focusOrigin,
      render: () => (
        <FocusText
          props={props}
          origin={focusOrigin}
          ink={focusInk}
          partsOfLevel={topParts}
          chip={false}
        />
      ),
    });
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [host, pathKey, focusOrigin]);
  useEffect(() => () => host?.(null), [host]);

  return (
    <>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 1.5 }}>
        {parts.map((part, index) => {
          return (
            <Box
              key={`${levelPath.join('.')}-${index}`}
              data-testid="part-chip"
              sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.25 }}
            >
              <Chip
                part={part}
                index={index}
                strokes={strokes}
                pressed={leaf === index}
                onClick={() => setPath([...levelPath, index])}
              />
              <Box sx={{ fontSize: 11, fontWeight: 600, color: colors.textSecondary, height: 14 }}>
                {chipRole(part)}
              </Box>
            </Box>
          );
        })}
      </Box>
      {/* With no host, the text sits under the chips, as before. */}
      {!host && (
        <FocusText props={props} origin={focusOrigin} ink={focusInk} partsOfLevel={topParts} />
      )}
      {!host && <BackLinks {...props} />}
    </>
  );
};

/**
 * The details of an atom of the meaning tree, a character with no parts: its
 * type chip and its story, as for a top character.
 */
export const AtomDetails: React.FC<{ char: string; strokes: string[] }> = ({ char, strokes }) => {
  const host = useFocusHost();
  const origin = useOrigin(char);
  const top: BreakdownPart = { c: char, s: strokes.map((_, i) => i), l: null };
  const props: DetailsProps = {
    char,
    strokes,
    path: [],
    setPath: () => undefined,
    levelPath: [],
    level: top,
    leaf: null,
    focus: top,
    parent: null,
    trail: [top],
  };
  const text = (chip: boolean) => (
    <FocusText props={props} origin={origin} ink={colors.text} partsOfLevel={[]} chip={chip} />
  );
  useEffect(() => {
    if (!host) return undefined;
    host({
      path: [],
      setPath: () => undefined,
      trail: [top],
      focus: top,
      strokes,
      ink: colors.text,
      origin,
      render: () => text(false),
    });
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [host, origin]);
  useEffect(() => () => host?.(null), [host]);
  return host ? null : text(true);
};
