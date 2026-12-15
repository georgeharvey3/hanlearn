import React from 'react';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import { keyframes, SxProps, Theme } from '@mui/material/styles';

import { colors, fonts } from '../../../theme';
import { copy } from '../../../copy';
import { useSlowLoad } from '../../../hooks/useSlowLoad';

const breathe = keyframes`
  0%, 100% { opacity: 0.25; }
  50% { opacity: 1; }
`;

/**
 * "Still loading…", once a load has run for 8 seconds (#664). It shows nothing
 * before then. Put it in the loading state of a screen whose load runs under
 * the load tracker: the clock starts when it mounts.
 */
export const SlowLoadHint: React.FC<{ sx?: SxProps<Theme> }> = ({ sx }) => {
  const slow = useSlowLoad();
  if (!slow) return null;
  return (
    <Box
      component="p"
      role="status"
      sx={[
        { m: 0, mt: 2, textAlign: 'center', fontSize: 15, color: colors.textSecondary },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {copy.shell.stillLoading}
    </Box>
  );
};

interface LoadingProps {
  /** The size of the character in px. A page uses 96; a small slot less. */
  size?: number;
  /**
   * Show "Still loading…" after 8 seconds. Only for a load under the load
   * tracker, which turns it into an error at 20 seconds: on any other load the
   * hint could stay forever.
   */
  slowHint?: boolean;
}

/** A large 学 that fades in and out while a page or a part of one loads. */
export const PageLoading: React.FC<LoadingProps> = ({ size = 96, slowHint = false }) => (
  <Box
    role="status"
    aria-label={copy.shell.loading}
    sx={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: size >= 96 ? '50vh' : size * 1.5,
    }}
  >
    <Box
      component="span"
      lang="zh"
      aria-hidden="true"
      sx={{
        fontFamily: fonts.hanzi,
        fontSize: size,
        lineHeight: 1,
        color: colors.text,
        animation: `${breathe} 1.6s ease-in-out infinite`,
        '@media (prefers-reduced-motion: reduce)': { animation: 'none', opacity: 0.6 },
      }}
    >
      {copy.shell.loadingMark}
    </Box>
    {slowHint && <SlowLoadHint />}
  </Box>
);

const actionSx = {
  height: 48,
  px: 3.5,
  boxSizing: 'border-box',
  borderRadius: 1,
  fontFamily: fonts.body,
  fontSize: 16,
  fontWeight: 600,
  textDecoration: 'none',
} as const;

interface ErrorProps {
  onRetry: () => void;
}

/** The red 错 stamp, a short message, "Try again" and "Home". */
export const PageError: React.FC<ErrorProps> = ({ onRetry }) => (
  <Box
    role="alert"
    sx={{
      minHeight: '50vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      textAlign: 'center',
      color: colors.text,
    }}
  >
    <Box
      lang="zh"
      aria-hidden="true"
      sx={{
        width: 96,
        height: 96,
        boxSizing: 'border-box',
        border: `3px solid ${colors.primaryLight}`,
        borderRadius: 1,
        color: colors.primaryLight,
        fontFamily: fonts.hanzi,
        fontSize: 64,
        lineHeight: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transform: 'rotate(-4deg)',
      }}
    >
      {copy.shell.errorStamp}
    </Box>
    <Box component="h1" sx={{ m: 0, mt: 3.5, fontSize: 22, fontWeight: 600 }}>
      {copy.shell.errorTitle}
    </Box>
    <Box component="p" sx={{ m: 0, mt: 1, fontSize: 16, color: colors.textSecondary }}>
      {copy.shell.errorBody}
    </Box>
    <Box sx={{ mt: 3.5, display: 'flex', gap: 1.5 }}>
      <ButtonBase
        onClick={onRetry}
        sx={{
          ...actionSx,
          bgcolor: colors.primaryDark,
          color: colors.white,
          '&:hover': { bgcolor: colors.primaryDarkHover },
        }}
      >
        {copy.shell.tryAgain}
      </ButtonBase>
      <Box
        component="a"
        href="/"
        sx={{
          ...actionSx,
          display: 'flex',
          alignItems: 'center',
          border: `1px solid ${colors.borderStrong}`,
          color: colors.text,
        }}
      >
        {copy.shell.home}
      </Box>
    </Box>
  </Box>
);
