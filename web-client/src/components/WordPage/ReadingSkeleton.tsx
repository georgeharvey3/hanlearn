import React from 'react';
import { Box, Skeleton } from '@mui/material';

import { copy } from '../../copy';
import { colors } from '../../theme';

interface Props {
  char: string;
  /** The heights of the pinyin line and the senses line. */
  pinyinHeight: number;
  sensesHeight: number;
  /** Stack the two lines, or set them side by side as the cells of a grid row. */
  stacked?: boolean;
}

/** The placeholder of the reading of one character while its lookup runs. */
const ReadingSkeleton: React.FC<Props> = ({ char, pinyinHeight, sensesHeight, stacked }) => {
  const pinyin = (
    <Skeleton
      variant="text"
      width={stacked ? 64 : '80%'}
      height={pinyinHeight}
      sx={{ bgcolor: colors.skeleton }}
    />
  );
  const senses = (
    <Skeleton
      variant="text"
      width={stacked ? 160 : '70%'}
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
