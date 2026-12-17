import React from 'react';
import { Box, Skeleton } from '@mui/material';

import { copy } from '../../copy';
import { colors } from '../../theme';

interface Props {
  char: string;
  /**
   * The heights of the pinyin line and the senses line. With no pinyin height
   * the pinyin line is left out, for a row that already knows its reading.
   */
  pinyinHeight?: number;
  sensesHeight: number;
  /**
   * Stack the two lines, or leave them to the parent's layout: the cells of a
   * grid row, or the lines of a flex column.
   */
  stacked?: boolean;
  /** The widths of the lines, in place of the defaults of the layout. */
  pinyinWidth?: number | string;
  sensesWidth?: number | string;
}

/** The placeholder of the reading of one character while its lookup runs. */
const ReadingSkeleton: React.FC<Props> = ({
  char,
  pinyinHeight,
  sensesHeight,
  stacked,
  pinyinWidth,
  sensesWidth,
}) => {
  const pinyin = pinyinHeight !== undefined && (
    <Skeleton
      variant="text"
      width={pinyinWidth ?? (stacked ? 64 : '80%')}
      height={pinyinHeight}
      sx={{ bgcolor: colors.skeleton }}
    />
  );
  const senses = (
    <Skeleton
      variant="text"
      width={sensesWidth ?? (stacked ? 160 : '70%')}
      height={sensesHeight}
      sx={{ bgcolor: colors.skeleton }}
    />
  );
  return (
    <Box
      role="progressbar"
      aria-label={copy.test.definitionLoading(char)}
      sx={
        stacked
          ? { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.75 }
          : { display: 'contents' }
      }
    >
      {pinyin}
      {senses}
    </Box>
  );
};

export default ReadingSkeleton;
