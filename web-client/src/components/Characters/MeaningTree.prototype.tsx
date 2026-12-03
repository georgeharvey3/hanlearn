/**
 * PROTOTYPE, throw away (#610). Variant M of /dev/breakdown: the meaning tree.
 * It reads /meaning-tree/<code point>.json, which
 * `node migration/meaningTree.prototype.js` writes. A part splits only when
 * its own character origin names its parts; an atom is a leaf.
 */
import React, { useEffect, useState } from 'react';
import { Box, ButtonBase, CircularProgress } from '@mui/material';

import { copy } from '../../copy';
import { colors, partInk } from '../../theme';
import { loadCharData } from '../../utils/charDataLoader';
import { CHAR_SIZE } from './size';

type Role = 'meaning' | 'sound' | 'empty' | 'unexplained' | 'shape';
type Kind = keyof typeof copy.test.protoMeaning.kind;

interface MeaningNode {
  c: string | null;
  s: number[];
  l?: string | null;
  y?: string;
  role?: Role | null;
  kind: Kind;
  story?: string;
  simplifiedFrom?: string;
  replaces?: string;
  parts?: MeaningNode[];
}

const text = copy.test.protoMeaning;
const WIKT = '⟨wikt⟩';
const ROLE_INK: Record<Role, string> = {
  meaning: '#1c2f6b',
  sound: '#b8323f',
  empty: '#8a8a8a',
  unexplained: '#b07d00',
  shape: '#5f6b7a',
};

const inkOf = (part: MeaningNode, index: number) =>
  part.role === 'empty' || part.role === 'unexplained'
    ? ROLE_INK[part.role]
    : partInk[index % partInk.length];

const useMeaningTree = (char: string) => {
  const [state, setState] = useState<{ tree: MeaningNode | null; strokes: string[] } | 'loading'>(
    'loading',
  );
  useEffect(() => {
    let cancelled = false;
    setState('loading');
    const name = char.codePointAt(0)!.toString(16);
    fetch(`/meaning-tree/${name}.json`)
      .then((r) =>
        r.ok && (r.headers.get('Content-Type') ?? '').includes('json') ? r.json() : null,
      )
      .then(
        (tree: MeaningNode | null) =>
          new Promise<void>((resolve) => {
            if (!tree) {
              if (!cancelled) setState({ tree: null, strokes: [] });
              return resolve();
            }
            loadCharData(
              char,
              (data) => {
                if (!cancelled)
                  setState({ tree, strokes: (data as { strokes: string[] }).strokes });
                resolve();
              },
              () => {
                if (!cancelled) setState({ tree, strokes: [] });
                resolve();
              },
            );
          }),
      )
      .catch(() => !cancelled && setState({ tree: null, strokes: [] }));
    return () => {
      cancelled = true;
    };
  }, [char]);
  return state;
};

const RoleChip: React.FC<{ role: Role }> = ({ role }) => (
  <Box
    component="span"
    sx={{
      fontSize: 12,
      fontWeight: 600,
      px: 1,
      py: 0.125,
      borderRadius: 999,
      border: `1px solid ${ROLE_INK[role]}`,
      color: ROLE_INK[role],
      whiteSpace: 'nowrap',
    }}
  >
    {text.role[role]}
  </Box>
);

const Glyph: React.FC<{ strokes: string[]; on: number[]; ink: string; size: number }> = ({
  strokes,
  on,
  ink,
  size,
}) => (
  <svg viewBox="0 0 1024 1024" width={size} height={size} aria-hidden="true">
    <g transform="translate(0, 900) scale(1, -1)">
      {on.map((s) => (
        <path key={s} d={strokes[s]} fill={ink} />
      ))}
    </g>
  </svg>
);

/** The text of one node: its role, label, pinyin, kind and story. */
const NodeText: React.FC<{ node: MeaningNode }> = ({ node }) => {
  const wikt = node.story?.startsWith(WIKT);
  const story = wikt ? node.story!.slice(WIKT.length).trim() : node.story;
  return (
    <Box
      sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, fontSize: 14, textAlign: 'left' }}
    >
      <Box sx={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: 1 }}>
        {node.role && <RoleChip role={node.role} />}
        {node.l && <Box sx={{ fontWeight: 600 }}>{node.l}</Box>}
        {node.y && <Box sx={{ color: colors.primaryDark, fontWeight: 600 }}>{node.y}</Box>}
        <Box sx={{ color: colors.textSecondary, fontSize: 12 }}>
          {text.kind[node.kind] ?? node.kind}
        </Box>
      </Box>
      {node.replaces && (
        <Box sx={{ color: colors.textSecondary }}>{text.replaces(node.replaces)}</Box>
      )}
      {node.simplifiedFrom && (
        <Box sx={{ color: colors.textSecondary }}>{text.simplifiedFrom(node.simplifiedFrom)}</Box>
      )}
      {story && (
        <Box sx={{ color: wikt ? '#6b5ca5' : colors.text }}>
          {story}
          {wikt && <Box sx={{ fontSize: 11, color: colors.textSecondary }}>{text.wiktionary}</Box>}
        </Box>
      )}
    </Box>
  );
};

const MeaningTreeBreakdown: React.FC<{ char: string }> = ({ char }) => {
  const state = useMeaningTree(char);
  const [path, setPath] = useState<number[]>([]);
  useEffect(() => setPath([]), [char]);

  if (state === 'loading') return <CircularProgress size={14} />;
  if (!state.tree)
    return <Box sx={{ fontSize: 13, color: colors.textSecondary }}>{text.missing}</Box>;

  const { tree, strokes } = state;
  const trail = [
    tree,
    ...path.map((_, d) => path.slice(0, d + 1).reduce((n, i) => n.parts![i], tree)),
  ];
  const focus = trail[trail.length - 1];
  // The level whose parts show: the focus when it splits, else its parent.
  // A top character that is an atom has no level of parts.
  const split = focus.parts || path.length === 0;
  const level = split ? focus : trail[trail.length - 2];
  const levelPath = split ? path : path.slice(0, -1);
  const leaf = split ? null : path[path.length - 1];
  const parts = level.parts ?? [];

  const inkOfStroke = new Map<number, string>();
  parts.forEach((p, i) => {
    if (leaf === null || leaf === i) p.s.forEach((s) => inkOfStroke.set(s, inkOf(p, i)));
  });
  const inLevel = new Set(level.s);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.25 }}>
      <svg viewBox="0 0 1024 1024" width={CHAR_SIZE} height={CHAR_SIZE} aria-hidden="true">
        <g transform="translate(0, 900) scale(1, -1)">
          {strokes.map((d, s) => (
            <path
              key={s}
              d={d}
              fill={
                inkOfStroke.get(s) ??
                (inLevel.has(s) && parts.length === 0 ? colors.text : colors.divider)
              }
              style={{ cursor: 'pointer' }}
              onClick={() => {
                const i = parts.findIndex((p) => p.s.includes(s));
                if (i >= 0) setPath([...levelPath, i]);
              }}
            />
          ))}
        </g>
      </svg>

      {path.length > 0 && (
        <Box
          sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, alignItems: 'center', fontSize: 15 }}
        >
          {trail.map((n, d) => (
            <React.Fragment key={d}>
              {d > 0 && <Box sx={{ color: colors.textSecondary }}>›</Box>}
              <ButtonBase
                disabled={d === trail.length - 1}
                onClick={() => setPath(path.slice(0, d))}
                lang="zh"
                sx={{
                  px: 0.5,
                  color: d === trail.length - 1 ? colors.text : colors.primaryDark,
                  fontWeight: 600,
                }}
              >
                {n.c ?? '·'}
              </ButtonBase>
            </React.Fragment>
          ))}
        </Box>
      )}

      {parts.length > 0 && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 1 }}>
          {parts.map((p, i) => (
            <ButtonBase
              key={`${levelPath.join('.')}-${i}`}
              aria-label={p.c ?? text.role[p.role ?? 'unexplained']}
              aria-pressed={leaf === i}
              onClick={() => setPath([...levelPath, i])}
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 0.25,
                p: 0.5,
                borderRadius: 1,
                border: `2px solid ${leaf === i ? inkOf(p, i) : colors.divider}`,
                bgcolor: colors.card,
              }}
            >
              <Glyph strokes={strokes} on={p.s} ink={inkOf(p, i)} size={32} />
              {p.role && (
                <Box sx={{ fontSize: 10, fontWeight: 600, color: ROLE_INK[p.role] }}>
                  {text.role[p.role]}
                </Box>
              )}
            </ButtonBase>
          ))}
        </Box>
      )}

      <Box sx={{ alignSelf: 'stretch' }}>
        <NodeText node={focus} />
      </Box>
      {path.length > 0 && (
        <ButtonBase
          onClick={() => setPath([])}
          sx={{ fontSize: 13, fontWeight: 600, color: colors.primaryDark }}
        >
          {text.whole}
        </ButtonBase>
      )}
    </Box>
  );
};

export default MeaningTreeBreakdown;
