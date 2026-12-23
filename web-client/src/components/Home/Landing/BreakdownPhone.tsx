// The breakdown phone: a character in the inks of its parts, as the word page
// draws it. The script lights the parts up one by one. The visitor picks a
// character and taps its parts.
import React from 'react';
import { Box, ButtonBase } from '@mui/material';

import { copy } from '../../../copy';
import { colors, fonts, partInk } from '../../../theme';
import { hanziSx } from '../../Test/Study/parts';
import { demoCharacters as characters } from './demoData';
import { DemoChoice, DemoHeader } from './DemoHeader';
import DemoPhone, { DemoPhoneProps, useDemo, useScript } from './DemoPhone';
import { CharStrokes, useStrokeData } from './StrokeChar';

const SIZE = 180;

/** The width of the invisible line that takes the tap round each stroke, in the 1024 box. */
const HIT_WIDTH = 100;

const chars = characters.map(({ char }) => char);

/** The character, each stroke in the ink of its part. A tap on a stroke picks its part. */
const InkCharacter: React.FC<{
  data: CharStrokes;
  partOf: (stroke: number) => number;
  inkOf: (part: number) => string;
  onPick: (part: number) => void;
}> = ({ data, partOf, inkOf, onPick }) => (
  <svg viewBox="0 0 1024 1024" width={SIZE} height={SIZE} aria-hidden="true">
    {/* Hanzi Writer draws its strokes upside down, with the baseline at 900. */}
    <g transform="translate(0, 900) scale(1, -1)">
      {data.strokes.map((d, i) => (
        <path key={i} d={d} fill={inkOf(partOf(i))} style={{ transition: 'fill 250ms' }} />
      ))}
      {data.strokes.map((d, i) => (
        <path
          key={`hit-${i}`}
          d={d}
          fill="transparent"
          stroke="transparent"
          strokeWidth={HIT_WIDTH}
          pointerEvents="all"
          style={{ cursor: 'pointer' }}
          onClick={() => onPick(partOf(i))}
        />
      ))}
    </g>
  </svg>
);

const BreakdownPhone: React.FC<DemoPhoneProps> = ({ width, still }) => {
  const [index, setIndex] = React.useState(0);
  // The part that is lit, or null for the whole character.
  const [lit, setLit] = React.useState<number | null>(null);
  const strokes = useStrokeData(chars);
  const { char, parts, story } = characters[index];
  const data = strokes[index];

  const pickChar = (i: number) => {
    setIndex(i);
    setLit(null);
  };
  const demo = useDemo({ still, onRestart: () => pickChar(0) });

  useScript(
    demo.playing,
    (at) => {
      parts.forEach((_, i) => at(1400 + i * 1800, () => setLit(i)));
      const wholeAt = 1400 + parts.length * 1800;
      at(wholeAt, () => setLit(null));
      at(wholeAt + 1600, () => pickChar((index + 1) % characters.length));
    },
    [index],
  );

  const togglePart = (i: number) => setLit((prev) => (prev === i ? null : i));
  const inkOf = (part: number) => (lit === null || lit === part ? partInk[part] : colors.divider);
  const partOf = (stroke: number) => parts.findIndex((part) => part.strokes.includes(stroke));

  return (
    <DemoPhone demo={demo} width={width}>
      <DemoHeader demo={demo}>
        {chars.map((c, i) => (
          <DemoChoice
            key={c}
            on={i === index}
            onClick={() => pickChar(i)}
            sx={{ fontFamily: fonts.hanzi, fontSize: 22, fontWeight: 400 }}
          >
            <span lang="zh">{c}</span>
          </DemoChoice>
        ))}
      </DemoHeader>

      <Box sx={{ mt: 1.5, height: SIZE, display: 'flex', justifyContent: 'center' }}>
        {data ? (
          <InkCharacter data={data} partOf={partOf} inkOf={inkOf} onPick={togglePart} />
        ) : (
          <Box data-testid="character-text" lang="zh" sx={hanziSx(150, { lineHeight: 1.2 })}>
            {char}
          </Box>
        )}
      </Box>

      <Box sx={{ mt: 1.5, display: 'flex', justifyContent: 'center', gap: 1.5 }}>
        {parts.map((part, i) => (
          <ButtonBase
            key={part.char}
            aria-pressed={lit === i}
            onClick={() => togglePart(i)}
            sx={{
              width: 56,
              height: 56,
              borderRadius: 1,
              border: `2px solid ${lit === i ? partInk[i] : colors.divider}`,
              bgcolor: colors.card,
              color: partInk[i],
              ...hanziSx(32),
            }}
          >
            <span lang="zh">{part.char}</span>
          </ButtonBase>
        ))}
      </Box>

      {/* The line keeps its height when no part is lit, so the story stays in place. */}
      <Box
        sx={{
          mt: 1.5,
          height: 28,
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'center',
          gap: 1,
          fontSize: 20,
        }}
      >
        {lit !== null && (
          <>
            <Box component="span" sx={{ fontWeight: 600 }}>
              {parts[lit].meaning}
            </Box>
            {parts[lit].pinyin && (
              <Box component="span" lang="zh-Latn" sx={{ fontSize: 16, color: colors.primaryDark }}>
                {parts[lit].pinyin}
              </Box>
            )}
          </>
        )}
      </Box>

      <Box
        component="p"
        sx={{
          m: 0,
          mt: 1.5,
          pt: 1.5,
          borderTop: `1px solid ${colors.divider}`,
          fontSize: 15,
          lineHeight: 1.45,
          color: colors.textSecondary,
          textAlign: 'center',
        }}
      >
        <Box component="span" sx={{ fontWeight: 600, mr: 0.75 }}>
          {copy.test.origin}
        </Box>
        {Array.from(story).map((ch, i) => {
          const part = parts.findIndex((p) => p.char === ch);
          return part === -1 ? (
            ch
          ) : (
            <Box key={i} component="span" lang="zh" sx={{ fontWeight: 700, color: partInk[part] }}>
              {ch}
            </Box>
          );
        })}
      </Box>
    </DemoPhone>
  );
};

export default BreakdownPhone;
