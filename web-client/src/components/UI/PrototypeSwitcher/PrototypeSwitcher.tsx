// PROTOTYPE: throwaway. A floating bar that cycles the `?variant=` search param.
import React, { useCallback, useEffect } from 'react';
import { useHistory, useLocation } from 'react-router-dom';
import { Box, IconButton } from '@mui/material';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import { copy } from '../../../copy';

export const useVariant = (variants: string[]): string => {
  const params = new URLSearchParams(useLocation().search);
  const v = params.get('variant') ?? variants[0];
  return variants.includes(v) ? v : variants[0];
};

const PrototypeSwitcher: React.FC<{ variants: string[]; names?: Record<string, string> }> = ({
  variants,
  names = {},
}) => {
  const history = useHistory();
  const location = useLocation();
  const current = useVariant(variants);

  const go = useCallback(
    (step: number) => {
      const i = (variants.indexOf(current) + step + variants.length) % variants.length;
      const params = new URLSearchParams(location.search);
      params.set('variant', variants[i]);
      history.replace({ ...location, search: params.toString() });
    },
    [current, variants, history, location],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'ArrowRight') go(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  if (import.meta.env.PROD) return null;

  return (
    <Box
      sx={{
        position: 'fixed',
        bottom: 88,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 2000,
        display: 'flex',
        alignItems: 'center',
        gap: 0.5,
        px: 1,
        py: 0.5,
        borderRadius: 999,
        bgcolor: '#111',
        color: '#fff',
        boxShadow: '0 4px 16px rgba(0,0,0,0.35)',
        fontFamily: 'system-ui, sans-serif',
        fontSize: 13,
      }}
    >
      <IconButton
        size="small"
        onClick={() => go(-1)}
        aria-label={copy.wordBank.proto.previous}
        sx={{ color: '#fff' }}
      >
        <ChevronLeftRoundedIcon />
      </IconButton>
      <Box component="span" sx={{ minWidth: 120, textAlign: 'center' }}>
        {current}
        {names[current] ? ` (${names[current]})` : ''}
      </Box>
      <IconButton
        size="small"
        onClick={() => go(1)}
        aria-label={copy.wordBank.proto.next}
        sx={{ color: '#fff' }}
      >
        <ChevronRightRoundedIcon />
      </IconButton>
    </Box>
  );
};

export default PrototypeSwitcher;
