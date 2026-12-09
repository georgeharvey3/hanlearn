import React from 'react';
import Box from '@mui/material/Box';

import { colors } from '../../theme';

/**
 * The count on a sentence tab: the words it could practise now. The link names
 * it to a screen reader. The seal red of the Study badge.
 */
const TabCount: React.FC<{ count: number; sx?: object }> = ({ count, sx }) => (
  <Box
    component="span"
    aria-hidden="true"
    data-testid="tab-count"
    sx={{
      minWidth: 18,
      height: 18,
      boxSizing: 'border-box',
      px: '5px',
      borderRadius: '4px',
      bgcolor: colors.primaryLight,
      color: colors.white,
      fontSize: 11,
      fontWeight: 700,
      lineHeight: 1,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
      ...sx,
    }}
  >
    {count > 99 ? '99+' : count}
  </Box>
);

export default TabCount;
