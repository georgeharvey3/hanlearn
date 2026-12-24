/**
 * The visual parts that the sentence tasks share with their demos on the
 * landing page (#647): the options of Comprehend, and the tiles and the marks
 * of Compose. They hold no state and load nothing.
 */
import React, { useId } from 'react';
import { Box, Theme } from '@mui/material';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import { SystemStyleObject } from '@mui/system';

import { copy } from '../../copy';
import { colors, fonts } from '../../theme';
import { AttemptMark } from '../../utils/answerCompare';
import { SentenceOption } from '../../utils/sentenceUtils';
import { Overline, hanziSx } from '../Test/Study/parts';

/** The space in pixels between two tiles. */
export const TILE_GAP = 6;

export const tileRowSx = { display: 'flex', flexWrap: 'wrap', gap: `${TILE_GAP}px` } as const;

/** One tile: a character or a segment on a key, large enough to tap. */
export const tileSx = {
  minWidth: 44,
  height: 44,
  boxSizing: 'border-box',
  px: 1,
  py: 0,
  border: `1px solid ${colors.borderStrong}`,
  borderRadius: 1,
  bgcolor: colors.white,
  color: colors.text,
  fontFamily: fonts.hanzi,
  fontSize: 24,
  lineHeight: 1,
  cursor: 'pointer',
} as const;

/** The look of each mark: a colour, and a shape that does not need the colour. */
const markSx: Record<Exclude<AttemptMark['kind'], 'gap'>, SystemStyleObject<Theme>> = {
  placed: { bgcolor: colors.successSurface, color: colors.success },
  misplaced: {
    bgcolor: colors.warningSurface,
    color: colors.warningText,
    borderBottom: `2px dashed ${colors.warningText}`,
  },
  extra: { bgcolor: colors.errorSurface, color: colors.error, textDecoration: 'line-through' },
};

const markBoxSx = {
  minWidth: 32,
  height: 40,
  boxSizing: 'border-box',
  px: 0.5,
  borderRadius: '3px',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  ...hanziSx(26, { lineHeight: 1 }),
} as const;

const gapSx = {
  ...markBoxSx,
  border: `2px dashed ${colors.borderStrong}`,
} as const;

/** The marks of a wrong attempt, in the tiles that made it. */
export const AttemptMarks: React.FC<{ marks: AttemptMark[][] }> = ({ marks }) => (
  <>
    <Overline component="span" sx={{ mt: 2.5 }}>
      {copy.sentence.lastAttempt}
    </Overline>
    <Box
      role="group"
      aria-label={copy.sentence.lastAttempt}
      lang="zh"
      sx={{ mt: 1, display: 'flex', flexWrap: 'wrap', gap: 0.75 }}
    >
      {marks.map((group, i) =>
        group.length === 1 && group[0].kind === 'gap' ? (
          <Box key={i} component="span" role="img" aria-label={copy.sentence.gap} sx={gapSx} />
        ) : (
          // One tile: its characters side by side in one box, each with its mark.
          <Box
            key={i}
            component="span"
            sx={{ display: 'inline-flex', borderRadius: '3px', overflow: 'hidden' }}
          >
            {group.map((mark, j) =>
              mark.kind === 'gap' ? null : (
                <Box
                  key={j}
                  component="span"
                  role="img"
                  aria-label={copy.sentence[mark.kind](mark.char)}
                  sx={{
                    ...markBoxSx,
                    ...markSx[mark.kind],
                    ...(group.length > 1 && { borderRadius: 0 }),
                  }}
                >
                  {mark.char}
                </Box>
              ),
            )}
          </Box>
        ),
      )}
    </Box>
  </>
);

/** The border and the background of an option, after the pick: the answer and a wrong pick. */
const OPTION_COLORS = {
  plain: { border: colors.divider, background: colors.card },
  answer: { border: colors.success, background: colors.successSurface },
  picked: { border: colors.error, background: colors.errorSurface },
};

/** The line that says how a task went. */
export const Outcome: React.FC<{ right: boolean; sx?: SystemStyleObject<Theme> }> = ({
  right,
  sx,
}) => (
  <Box
    role="status"
    sx={{
      display: 'flex',
      alignItems: 'center',
      gap: 0.75,
      color: right ? colors.success : colors.error,
      fontSize: 15,
      fontWeight: 600,
      ...sx,
    }}
  >
    {right ? (
      <CheckRoundedIcon sx={{ fontSize: 18 }} />
    ) : (
      <CloseRoundedIcon sx={{ fontSize: 18 }} />
    )}
    {right ? copy.sentenceTabs.right : copy.sentenceTabs.wrong}
  </Box>
);

/** The English options of a sentence. After the pick, the outcome shows above them. */
export const Options: React.FC<{
  options: readonly SentenceOption[];
  /** The id of the right option. */
  answer: string;
  /** The id of the picked option, or null before the pick. */
  picked: string | null;
  onPick: (option: SentenceOption) => void;
  /** Extra style of each option. */
  optionSx?: SystemStyleObject<Theme>;
}> = ({ options, answer, picked, onPick, optionSx }) => {
  const hasPicked = picked !== null;
  const pickedRight = picked === answer;
  const descriptionId = useId();
  return (
    <>
      {hasPicked && <Outcome right={pickedRight} sx={{ mt: 2 }} />}
      <Box
        role="group"
        aria-label={copy.sentence.options}
        sx={{ mt: hasPicked ? 1 : 2, display: 'flex', flexDirection: 'column', gap: 1 }}
      >
        {options.map((option) => {
          const isAnswer = option.id === answer;
          const isPicked = option.id === picked;
          const marked = hasPicked && (isAnswer || isPicked);
          const { border, background } =
            OPTION_COLORS[
              !hasPicked ? 'plain' : isAnswer ? 'answer' : isPicked ? 'picked' : 'plain'
            ];
          return (
            <React.Fragment key={option.id}>
              <Box
                component="button"
                type="button"
                onClick={() => onPick(option)}
                aria-describedby={marked ? `${descriptionId}-${option.id}` : undefined}
                sx={{
                  p: 1.75,
                  textAlign: 'left',
                  fontFamily: fonts.body,
                  fontSize: 17,
                  lineHeight: 1.4,
                  color: colors.text,
                  cursor: hasPicked ? 'default' : 'pointer',
                  borderRadius: 1,
                  border: `1px solid ${border}`,
                  bgcolor: background,
                  ...optionSx,
                }}
              >
                {option.english}
              </Box>
              {marked && (
                <Box component="span" id={`${descriptionId}-${option.id}`} sx={{ display: 'none' }}>
                  {isAnswer ? copy.sentence.answerOption : copy.sentence.pickedOption}
                </Box>
              )}
            </React.Fragment>
          );
        })}
      </Box>
    </>
  );
};
