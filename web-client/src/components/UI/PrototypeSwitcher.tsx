// PROTOTYPE: the floating bar that flips between the variants of a page,
// through the `?variant=` search param. Hidden in a production build.
import React, { useCallback, useEffect } from 'react';
import { useHistory, useLocation } from 'react-router-dom';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';

const PrototypeSwitcher: React.FC<{ variants: { key: string; name: string }[] }> = ({
  variants,
}) => {
  const history = useHistory();
  const location = useLocation();
  const current = new URLSearchParams(location.search).get('variant') ?? variants[0].key;
  const index = Math.max(
    0,
    variants.findIndex((v) => v.key === current),
  );

  const go = useCallback(
    (step: number) => {
      const next = variants[(index + step + variants.length) % variants.length];
      const params = new URLSearchParams(location.search);
      params.set('variant', next.key);
      history.replace({ search: params.toString() });
      window.scrollTo(0, 0);
    },
    [history, index, location.search, variants],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.closest('input, textarea, [contenteditable="true"]') || t.isContentEditable))
        return;
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'ArrowRight') go(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  if (import.meta.env.PROD) return null;

  const arrow = {
    width: 36,
    height: 36,
    borderRadius: '18px',
    color: '#fff',
    fontSize: 18,
    '&:hover': { bgcolor: 'rgba(255,255,255,0.15)' },
  };
  const v = variants[index];
  return (
    <Box
      sx={{
        position: 'fixed',
        bottom: 16,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        px: 1,
        height: 48,
        borderRadius: '24px',
        bgcolor: '#111',
        color: '#fff',
        fontFamily: 'monospace',
        fontSize: 13,
        boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
        whiteSpace: 'nowrap',
      }}
    >
      <ButtonBase sx={arrow} onClick={() => go(-1)} aria-label="Previous variant">
        ←
      </ButtonBase>
      <Box sx={{ minWidth: 160, textAlign: 'center' }}>
        {v.key} ({v.name})
      </Box>
      <ButtonBase sx={arrow} onClick={() => go(1)} aria-label="Next variant">
        →
      </ButtonBase>
    </Box>
  );
};

export default PrototypeSwitcher;
