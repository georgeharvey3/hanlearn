// The five directions a word is tested in, next to the Test phone.
import React from 'react';
import Box from '@mui/material/Box';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import MicNoneOutlinedIcon from '@mui/icons-material/MicNoneOutlined';
import VolumeUpRoundedIcon from '@mui/icons-material/VolumeUpRounded';

import { copy } from '../../../copy';
import { colors } from '../../../theme';

const { faces, steps } = copy.landing.directions;
type Face = keyof typeof faces;

// The directions in the order the steps in the copy name them.
const directions: { q: Face; a: Face }[] = [
  { q: 'char', a: 'meaning' },
  { q: 'pinyin', a: 'meaning' },
  { q: 'meaning', a: 'pinyin' },
  { q: 'char', a: 'pinyin' },
  { q: 'meaning', a: 'char' },
];

/**
 * One side of a direction. The sound has the icon of the study screen: the
 * learner hears it when it is the question and says it when it is the answer.
 * The icon only shows this, so it is not a button.
 */
const DirectionFace: React.FC<{ face: Face; side: 'question' | 'answer' }> = ({ face, side }) => {
  const Icon = side === 'question' ? VolumeUpRoundedIcon : MicNoneOutlinedIcon;
  return (
    <>
      {faces[face]}
      {face === 'pinyin' && (
        <Icon aria-hidden sx={{ fontSize: '1.2em', ml: '0.3em', flexShrink: 0 }} />
      )}
    </>
  );
};

const DirectionList: React.FC<{ sx?: object }> = ({ sx }) => (
  <Box component="ol" sx={{ listStyle: 'none', p: 0, m: 0, textAlign: 'left', ...sx }}>
    {directions.map(({ q, a }, i) => (
      <Box
        component="li"
        key={steps[i]}
        sx={{
          py: 1,
          borderBottom: i < directions.length - 1 ? `1px solid ${colors.borderStrong}` : 'none',
        }}
      >
        <Box sx={{ fontSize: { xs: 16, sm: 17 }, fontWeight: 600, color: colors.text }}>
          {steps[i]}
        </Box>
        <Box
          sx={{ display: 'flex', alignItems: 'center', fontSize: 14, color: colors.textSecondary }}
        >
          <DirectionFace face={q} side="question" />
          <ArrowForwardRounded aria-hidden sx={{ fontSize: '1.15em', mx: '0.4em', opacity: 0.7 }} />
          <DirectionFace face={a} side="answer" />
        </Box>
      </Box>
    ))}
  </Box>
);

export default DirectionList;
