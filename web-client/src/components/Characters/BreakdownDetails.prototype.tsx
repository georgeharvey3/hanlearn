/**
 * PROTOTYPE, throw away. Three variants of everything under the big character
 * of the breakdown: the chips, the origin and the line of the tapped part.
 * Switch with `?variant=A|B|C` or the floating bar.
 *
 * Question: how do the origin of the character and the details of the tapped
 * part sit together, when "Meaning: 心 heart" reads as the meaning of the
 * character, and the origin line splits the tapped chip from its details?
 *
 * Shared rules of all three: the origin of the character shows only while no
 * part is tapped; a tapped part shows its own origin (from its own breakdown
 * file); a meaning-and-sound origin becomes a role on each part.
 */
import React, { useEffect, useState } from 'react';
import { Box, ButtonBase, Tooltip } from '@mui/material';

import { copy } from '../../copy';
import { BreakdownPart, Origin, breakdownOf } from '../../services/breakdownService';
import { colors, fonts, partInk } from '../../theme';
import ReportPartButton from './ReportPartButton';
import { hasFont, useFocusHost } from './BreakdownFocus.prototype';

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

type Role = { kind: 'meaning'; gloss?: string } | { kind: 'sound'; pinyin?: string } | null;

/** The role of a part in the meaning-and-sound origin of the node above it. */
const roleOf = (origin: Origin | undefined, part: BreakdownPart): Role => {
  if (!origin || !part.c) return null;
  if (origin.m?.c === part.c) return { kind: 'meaning', gloss: origin.m.l };
  if (origin.n?.c === part.c) return { kind: 'sound', pinyin: origin.n.y ?? part.y };
  return null;
};

const roleText = (role: Role) => {
  if (!role) return null;
  if (role.kind === 'sound') return role.pinyin ? copy.test.protoGivesSound(role.pinyin) : null;
  return role.gloss ? copy.test.protoHintsMeaning(role.gloss) : copy.test.protoHintsMeaningBare;
};

/** The etymology type of the character, as a chip. A tap or a hover shows what it means. */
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
      {k && <OneChip type={copy.test.protoType[k]} />}
      {full && (
        <OneChip
          type={{
            label: copy.test.protoRadicalOf(full),
            explain: copy.test.protoRadicalExplain(full),
          }}
        />
      )}
    </Box>
  );
};

/** A story origin as text, each part character in the ink of its part. */
const Story: React.FC<{ origin?: Origin; parts?: BreakdownPart[]; sx?: object }> = ({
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
        {part.y}
      </Box>
    )}
  </Box>
);

/**
 * The tag under a chip. A part of the meaning tree (#610) carries its own
 * role; a part of the breakdown files takes it from the origin above it.
 */
const chipRole = (part: BreakdownPart, r: Role): string | null => {
  const role = part.r ?? r?.kind;
  if (role === 'meaning') return copy.test.protoRoleMeaning;
  if (role === 'sound') return copy.test.protoRoleSound;
  if (role === 'shape') return copy.test.protoRoleShape;
  if (role === 'empty') return copy.test.protoRoleEmpty;
  return null;
};

/* ------------------------------------------------------------------ */
/* A: Part card. Role tag under each chip; a card under the chips.     */
/* ------------------------------------------------------------------ */

/** The text of the focus of variant A: the part, its type, role, story and report. */
const FocusText: React.FC<{
  props: DetailsProps;
  origin?: Origin;
  role: Role;
  ink: string;
  partsOfLevel: BreakdownPart[];
  /** False when the host draws the type chip in its corner. */
  chip?: boolean;
}> = ({ props, origin, role, ink, partsOfLevel, chip = true }) => {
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
            {copy.test.protoChangedForm(focus.c)}
          </Box>
        )}
        {focus.w && (
          <Box lang="zh" sx={{ fontSize: 13, color: colors.textSecondary }}>
            {copy.test.protoWrittenFor(focus.w)}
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

export const VariantA: React.FC<DetailsProps> = (props) => {
  const { strokes, path, setPath, levelPath, level, leaf, focus, parent, trail } = props;
  const host = useFocusHost();
  const levelOrigin = useOrigin(level.c);
  const focusOrigin = useOrigin(parent ? focus.c : props.char) ?? (parent ? focus.o : undefined);
  const parts = level.p!;
  // The role of the tapped part comes from the origin of the node above it.
  const parentOrigin = useOrigin(parent?.c ?? null);
  const role = parent ? roleOf(parentOrigin, focus) : null;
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
      role: roleText(role),
      origin: focusOrigin,
      render: () => (
        <FocusText
          props={props}
          origin={focusOrigin}
          role={role}
          ink={focusInk}
          partsOfLevel={topParts}
          chip={false}
        />
      ),
    });
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [host, pathKey, focusOrigin, parentOrigin]);
  useEffect(() => () => host?.(null), [host]);

  return (
    <>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 1.5 }}>
        {parts.map((part, index) => {
          const r = roleOf(levelOrigin, part);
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
                {chipRole(part, r)}
              </Box>
            </Box>
          );
        })}
      </Box>
      {/* With no host, the text sits under the chips, as before. */}
      {!host && (
        <FocusText
          props={props}
          origin={focusOrigin}
          role={role}
          ink={focusInk}
          partsOfLevel={topParts}
        />
      )}
      {!host && <BackLinks {...props} />}
    </>
  );
};

/**
 * PROTOTYPE (#610): variant A for an atom of the meaning tree, a character
 * with no parts: its type chip and its story, as for a top character.
 */
export const AtomA: React.FC<{ char: string; strokes: string[] }> = ({ char, strokes }) => {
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
    <FocusText
      props={props}
      origin={origin}
      role={null}
      ink={colors.text}
      partsOfLevel={[]}
      chip={chip}
    />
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
      role: null,
      origin,
      render: () => text(false),
    });
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [host, origin]);
  useEffect(() => () => host?.(null), [host]);
  return host ? null : text(true);
};

/* ------------------------------------------------------------------ */
/* B: Equation. Parts as a sum with captions; breadcrumb navigation.   */
/* ------------------------------------------------------------------ */

export const VariantB: React.FC<DetailsProps> = (props) => {
  const { char, strokes, path, setPath, levelPath, level, leaf, focus, parent, trail } = props;
  const levelOrigin = useOrigin(level.c);
  const focusOrigin = useOrigin(parent ? focus.c : null) ?? (parent ? focus.o : undefined);
  const parts = level.p!;

  return (
    <>
      {path.length > 0 && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, fontSize: 18 }}>
          {trail.map((node, depth) => {
            const last = depth === trail.length - 1;
            return (
              <React.Fragment key={depth}>
                {depth > 0 && <Box sx={{ color: colors.textSecondary, fontSize: 14 }}>›</Box>}
                <ButtonBase
                  disabled={last}
                  onClick={() => setPath(path.slice(0, depth))}
                  lang="zh"
                  sx={{
                    fontSize: 20,
                    px: 0.75,
                    minHeight: 36,
                    borderRadius: 1,
                    color: last ? colors.text : colors.primaryDark,
                    fontWeight: last ? 700 : 500,
                    textDecoration: last ? 'none' : 'underline',
                  }}
                >
                  {node.c ?? '…'}
                </ButtonBase>
              </React.Fragment>
            );
          })}
        </Box>
      )}
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'center', gap: 1 }}>
        {parts.map((part, index) => {
          const r = roleOf(levelOrigin, part);
          const caption =
            r?.kind === 'sound'
              ? (r.pinyin ?? part.y)
              : r?.kind === 'meaning'
                ? (r.gloss ?? part.l)
                : part.l;
          return (
            <React.Fragment key={`${levelPath.join('.')}-${index}`}>
              {index > 0 && (
                <Box
                  sx={{ alignSelf: 'center', mt: -2.5, color: colors.textSecondary, fontSize: 20 }}
                >
                  +
                </Box>
              )}
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  width: 72,
                  gap: 0.25,
                }}
              >
                <Chip
                  part={part}
                  index={index}
                  strokes={strokes}
                  pressed={leaf === index}
                  onClick={() => setPath([...levelPath, index])}
                />
                <Box
                  sx={{
                    fontSize: 12,
                    textAlign: 'center',
                    color: inkOf(index),
                    fontWeight: 600,
                    lineHeight: 1.2,
                  }}
                >
                  {caption}
                </Box>
                {r && (
                  <Box
                    sx={{
                      fontSize: 10,
                      textTransform: 'uppercase',
                      letterSpacing: 0.5,
                      color: colors.textSecondary,
                    }}
                  >
                    {r.kind === 'sound' ? copy.test.protoRoleSound : copy.test.protoRoleMeaning}
                  </Box>
                )}
              </Box>
            </React.Fragment>
          );
        })}
        <Box sx={{ alignSelf: 'center', mt: -2.5, color: colors.textSecondary, fontSize: 20 }}>
          =
        </Box>
        <Box lang="zh" sx={{ alignSelf: 'center', mt: -2.5, fontSize: 32, fontWeight: 700 }}>
          {level.c ?? char}
        </Box>
      </Box>
      <Box
        aria-live="polite"
        sx={{
          minHeight: 48,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 0.5,
        }}
      >
        {!parent && <TypeChip origin={levelOrigin} />}
        {!parent && <Story origin={levelOrigin} parts={parts} />}
        {parent && leaf !== null && (
          <>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                flexWrap: 'wrap',
                justifyContent: 'inherit',
              }}
            >
              <LabelPinyin part={focus} />
              <TypeChip origin={focusOrigin} part={focus} />
            </Box>
            <Story origin={focusOrigin} sx={{ fontSize: 13, color: colors.textSecondary }} />
          </>
        )}
        {parent && leaf === null && (
          <Story origin={focusOrigin} sx={{ fontSize: 13, color: colors.textSecondary }} />
        )}
        <Report {...props} />
      </Box>
    </>
  );
};

/* ------------------------------------------------------------------ */
/* C: Part list. One row per part; the tapped row opens in place.      */
/* ------------------------------------------------------------------ */

export const VariantC: React.FC<DetailsProps> = (props) => {
  const { strokes, setPath, levelPath, level, leaf, focus, parent } = props;
  const levelOrigin = useOrigin(level.c);
  const focusOrigin = useOrigin(parent ? focus.c : null) ?? (parent ? focus.o : undefined);
  const parts = level.p!;

  return (
    <>
      {!parent && <TypeChip origin={levelOrigin} />}
      {!parent && <Story origin={levelOrigin} parts={parts} />}
      {parent && leaf === null && (
        // The focus splits: its own origin heads its list of parts.
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.25 }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              flexWrap: 'wrap',
              justifyContent: 'inherit',
            }}
          >
            <LabelPinyin part={focus} />
            <TypeChip origin={focusOrigin} part={focus} />
          </Box>
          <Story
            origin={focusOrigin}
            parts={parts}
            sx={{ fontSize: 13, color: colors.textSecondary }}
          />
        </Box>
      )}
      <Box
        sx={{ width: '100%', maxWidth: 360, display: 'flex', flexDirection: 'column', gap: 0.75 }}
      >
        {parts.map((part, index) => {
          const r = roleOf(levelOrigin, part);
          const open = leaf === index;
          return (
            <Box
              key={`${levelPath.join('.')}-${index}`}
              sx={{
                borderRadius: 2,
                bgcolor: colors.card,
                border: `1px solid ${open ? inkOf(index) : colors.divider}`,
                overflow: 'hidden',
              }}
            >
              <ButtonBase
                onClick={() => setPath(open ? levelPath : [...levelPath, index])}
                aria-expanded={open}
                sx={{
                  width: '100%',
                  justifyContent: 'flex-start',
                  gap: 1.5,
                  p: 1,
                  textAlign: 'left',
                }}
              >
                <Box
                  sx={{
                    width: 40,
                    height: 40,
                    flexShrink: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: 1,
                    bgcolor: colors.paper,
                  }}
                >
                  <PartGlyph part={part} strokes={strokes} ink={inkOf(index)} size={32} />
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <LabelPinyin part={part} size={14} />
                </Box>
                {r && (
                  <Box
                    sx={{
                      fontSize: 11,
                      fontWeight: 700,
                      px: 1,
                      py: 0.25,
                      borderRadius: 8,
                      color: inkOf(index),
                      border: `1px solid ${inkOf(index)}`,
                    }}
                  >
                    {r.kind === 'sound' ? copy.test.protoRoleSound : copy.test.protoRoleMeaning}
                  </Box>
                )}
              </ButtonBase>
              {open && (
                <Box
                  aria-live="polite"
                  sx={{ px: 1.5, pb: 1, display: 'flex', flexDirection: 'column', gap: 0.5 }}
                >
                  <TypeChip origin={focusOrigin} part={focus} />
                  {focusOrigin?.t && (
                    <Story
                      origin={focusOrigin}
                      sx={{ textAlign: 'left', fontSize: 13, color: colors.textSecondary }}
                    />
                  )}
                  <Box sx={{ ml: -1 }}>
                    <Report {...props} />
                  </Box>
                </Box>
              )}
            </Box>
          );
        })}
      </Box>
      <BackLinks {...props} />
    </>
  );
};

export const variants = { A: VariantA, B: VariantB, C: VariantC } as const;
export const variantNames: Record<keyof typeof variants, string> = {
  A: 'Part card',
  B: 'Equation + breadcrumb',
  C: 'Part list',
};
