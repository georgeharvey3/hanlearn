import React from 'react';
import { Box } from '@mui/material';

import { copy } from '../../../copy';
import { colors } from '../../../theme';
import { StudyButton } from '../Study/parts';
import StudyScreen, { StudyBody } from '../Study/StudyScreen';
import StudyTop from '../Study/StudyTop';

interface Props {
  onRetry: () => void;
  onHome: () => void;
}

/**
 * The Test page when the words did not load, or took more than 20 seconds
 * (#664). It keeps the session frame of the loading state: the bar and its ✕
 * stay where they were, and the message and Retry take the place of the card.
 * It never says "nothing due": nobody knows what is due.
 */
const SessionLoadError: React.FC<Props> = ({ onRetry, onHome }) => (
  <StudyScreen>
    <StudyTop stage={copy.study.stageTest} done={0} total={0} hideCount onEnd={onHome} />
    <StudyBody>
      <Box sx={{ pt: 8, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
        <Box
          component="p"
          role="alert"
          sx={{ m: 0, fontSize: 17, fontWeight: 600, color: colors.text, textAlign: 'center' }}
        >
          {copy.study.loadFailed}
        </Box>
        <StudyButton variant="primary" onClick={onRetry} sx={{ minWidth: 160 }}>
          {copy.study.retry}
        </StudyButton>
      </Box>
    </StudyBody>
  </StudyScreen>
);

export default SessionLoadError;
