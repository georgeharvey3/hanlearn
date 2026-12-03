/**
 * PROTOTYPE, throw away. Variant A of the breakdown details puts the tapped
 * part in the host's header, in place of the text of the character, with a
 * breadcrumb back. The host provides the context and draws FocusHeader; a host
 * with no context gets the card under the chips.
 */
import React, { createContext, useContext, useState } from 'react';
import { Box, ButtonBase } from '@mui/material';

import { BreakdownPart, Origin } from '../../services/breakdownService';
import { colors } from '../../theme';

export interface FocusInfo {
  path: number[];
  setPath: (path: number[]) => void;
  /** The node at each step of the path, the top character first. */
  trail: BreakdownPart[];
  focus: BreakdownPart;
  /** The stroke outlines of the top character. */
  strokes: string[];
  ink: string;
  /** The role line, such as "Gives the sound mén". */
  role: string | null;
  origin?: Origin;
  /** The type chip, the story and the report button, drawn by the variant. */
  render: (info: FocusInfo) => React.ReactNode;
}

type Setter = (info: FocusInfo | null) => void;

const FocusContext = createContext<Setter | null>(null);

export const useFocusHost = () => useContext(FocusContext);

/** A host of the focus: gives the context and the current focus. */
export const useFocusState = (): [FocusInfo | null, React.FC<{ children: React.ReactNode }>] => {
  const [info, setInfo] = useState<FocusInfo | null>(null);
  const [Provider] = useState(() => {
    const FocusProvider = ({ children }: { children: React.ReactNode }) => (
      <FocusContext.Provider value={setInfo}>{children}</FocusContext.Provider>
    );
    return FocusProvider;
  });
  return [info, Provider];
};

/** A character the fonts may lack (outside the BMP) draws from its strokes. */
export const hasFont = (c: string | null): c is string => !!c && c.codePointAt(0)! <= 0xffff;

export const GlyphOf: React.FC<{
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

/** The breadcrumb from the top character down to the tapped part. */
export const Breadcrumb: React.FC<{ info: FocusInfo }> = ({ info }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 0.5 }}>
    {info.trail.map((node, depth) => {
      const last = depth === info.trail.length - 1;
      return (
        <React.Fragment key={depth}>
          {depth > 0 && <Box sx={{ color: colors.textSecondary, fontSize: 13 }}>›</Box>}
          <ButtonBase
            disabled={last}
            onClick={() => info.setPath(info.path.slice(0, depth))}
            lang="zh"
            sx={{
              fontSize: 16,
              minHeight: 32,
              px: 0.5,
              borderRadius: 1,
              color: last ? colors.text : colors.primaryDark,
              fontWeight: last ? 700 : 500,
              textDecoration: last ? 'none' : 'underline',
            }}
          >
            {hasFont(node.c) ? (
              node.c
            ) : (
              <GlyphOf
                part={node}
                strokes={info.strokes}
                ink={last ? colors.text : colors.primaryDark}
                size={18}
              />
            )}
          </ButtonBase>
        </React.Fragment>
      );
    })}
  </Box>
);

export const FocusHeader: React.FC<{ info: FocusInfo }> = ({ info }) => (
  <Box aria-live="polite" sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
    <Breadcrumb info={info} />
    {info.render(info)}
  </Box>
);
