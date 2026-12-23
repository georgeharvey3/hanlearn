import React from 'react';
import { Box, IconButton } from '@mui/material';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';

import { copy } from '../../../copy';
import { colors, fonts } from '../../../theme';
import { Demo } from './DemoPhone';

/** The choices at the top of a demo screen, and the X that hands the phone back. */
export const DemoHeader: React.FC<{ demo: Demo; children: React.ReactNode }> = ({
  demo,
  children,
}) => (
  <Box sx={{ display: 'flex', alignItems: 'center', height: 56, mx: -1.5, flexShrink: 0 }}>
    <IconButton
      aria-label={copy.landing.phone.watch}
      onClick={demo.release}
      sx={{
        width: 40,
        height: 44,
        color: colors.textSecondary,
        visibility: demo.auto ? 'hidden' : 'visible',
      }}
    >
      <CloseRoundedIcon sx={{ fontSize: 22 }} />
    </IconButton>
    <Box sx={{ flex: 1, display: 'flex', justifyContent: 'space-between', gap: 0.5, pr: 5 }}>
      {children}
    </Box>
  </Box>
);

/** One choice of the header. */
export const DemoChoice: React.FC<{
  on: boolean;
  onClick: () => void;
  sx?: object;
  children: React.ReactNode;
}> = ({ on, onClick, sx, children }) => (
  <Box
    component="button"
    type="button"
    aria-pressed={on}
    onClick={onClick}
    sx={{
      flex: 1,
      minWidth: 0,
      height: 44,
      p: 0,
      borderRadius: 1,
      border: `1px solid ${on ? colors.primaryDark : colors.borderStrong}`,
      bgcolor: on ? colors.primaryDark : colors.card,
      color: on ? colors.white : colors.text,
      fontFamily: fonts.body,
      fontSize: 13,
      fontWeight: 600,
      cursor: 'pointer',
      ...sx,
    }}
  >
    {children}
  </Box>
);
