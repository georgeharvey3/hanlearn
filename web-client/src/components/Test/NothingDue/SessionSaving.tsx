import React from 'react';
import { Box, CircularProgress } from '@mui/material';

import { copy } from '../../../copy';
import { colors } from '../../../theme';
import { StudyButton } from '../Study/parts';
import StudyScreen, { StudyBody } from '../Study/StudyScreen';
import StudyTop from '../Study/StudyTop';

interface Props {
  /** True once the save failed, or took more than 20 seconds. */
  failed: boolean;
  onRetry: () => void;
  onLeave: () => void;
}

/**
 * The finish of a session while its results save (#670). The summary shows
 * only once they are saved, so nobody leaves before then by accident. While it
 * saves, the ✕ of the bar does nothing. A failed save offers Retry, and a way
 * out that says what it costs.
 */
const SessionSaving: React.FC<Props> = ({ failed, onRetry, onLeave }) => (
  <StudyScreen>
    <StudyTop
      stage={copy.study.stageTest}
      done={0}
      total={0}
      hideCount
      onEnd={failed ? onLeave : () => {}}
    />
    <StudyBody>
      <Box sx={{ pt: 8, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
        {failed ? (
          <>
            <Box role="alert" sx={{ textAlign: 'center' }}>
              <Box component="p" sx={{ m: 0, fontSize: 17, fontWeight: 600, color: colors.text }}>
                {copy.study.saveFailed}
              </Box>
              <Box component="p" sx={{ m: 0, mt: 1, fontSize: 15, color: colors.textSecondary }}>
                {copy.study.saveFailedDetail}
              </Box>
            </Box>
            <StudyButton variant="primary" onClick={onRetry} sx={{ minWidth: 160 }}>
              {copy.study.retry}
            </StudyButton>
            <StudyButton onClick={onLeave} sx={{ minWidth: 160 }}>
              {copy.study.leaveUnsaved}
            </StudyButton>
          </>
        ) : (
          <>
            <CircularProgress
              size={40}
              thickness={4}
              aria-label={copy.study.saving}
              sx={{ color: colors.primaryDark }}
            />
            <Box component="p" sx={{ m: 0, fontSize: 17, color: colors.text }}>
              {copy.study.saving}
            </Box>
          </>
        )}
      </Box>
    </StudyBody>
  </StudyScreen>
);

export default SessionSaving;
