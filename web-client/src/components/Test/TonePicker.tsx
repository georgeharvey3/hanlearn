import React, { useRef } from 'react';
import { Box, ButtonBase } from '@mui/material';
import KeyboardRoundedIcon from '@mui/icons-material/KeyboardRounded';

import { copy } from '../../copy';
import { colors, fonts } from '../../theme';
import { formatPinyin } from '../../utils/pinyinMarks';
import { TONES, Tone } from '../../utils/tonePicker';

interface TonePickerProps {
  syllables: string[];
  taps: (Tone | null)[];
  /** The syllables that the last "Incorrect tones" marked. */
  wrong: boolean[];
  onTap: (index: number, tone: Tone) => void;
  onUseKeyboard: () => void;
}

// A tone button is a tap target during a session on a phone.
const TONE_BUTTON = 44;

/**
 * The tone picker of a spoken pinyin answer (#630): one row for each heard
 * syllable, with a button for each of the five tones. The recognizer gives
 * the syllables, and only the learner gives the tones.
 */
const TonePicker: React.FC<TonePickerProps> = ({
  syllables,
  taps,
  wrong,
  onTap,
  onUseKeyboard,
}) => {
  const rows = useRef<(HTMLDivElement | null)[]>([]);

  // A long word puts its last rows below the fold on a phone. After a tap,
  // bring the next row without a tone into view, so the learner need not
  // scroll. 'nearest' leaves the page still when that row already shows.
  const tapTone = (index: number, tone: Tone) => {
    onTap(index, tone);
    const next = syllables.findIndex((_, j) => j > index && (taps[j] ?? null) === null);
    if (next === -1) return;
    const reduce =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    rows.current[next]?.scrollIntoView?.({
      block: 'nearest',
      behavior: reduce ? 'auto' : 'smooth',
    });
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      {syllables.map((syllable, i) => {
        const tap = taps[i] ?? null;
        const marked = wrong[i] === true;
        const wrongId = `tone-wrong-${i}`;
        return (
          <Box
            key={i}
            ref={(el: HTMLDivElement | null) => {
              rows.current[i] = el;
            }}
            role="group"
            aria-label={syllable}
            aria-describedby={marked ? wrongId : undefined}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              px: 1,
              py: 0.5,
              borderRadius: 1,
              bgcolor: marked ? colors.warningSurface : colors.card,
              border: `${marked ? 2 : 1}px solid ${marked ? colors.warningText : colors.borderStrong}`,
            }}
          >
            <Box
              aria-hidden="true"
              sx={{
                flex: 1,
                minWidth: 0,
                fontFamily: fonts.body,
                fontSize: 20,
                color: tap === null ? colors.textSecondary : colors.text,
                textAlign: 'center',
              }}
            >
              {tap === null ? syllable : formatPinyin(`${syllable}${tap}`)}
            </Box>
            {marked && (
              <Box id={wrongId} sx={{ display: 'none' }}>
                {copy.test.wrongTone}
              </Box>
            )}
            {TONES.map((tone) => {
              const pressed = tap === tone;
              return (
                <ButtonBase
                  key={tone}
                  aria-label={copy.test.toneButton(tone)}
                  aria-pressed={pressed}
                  onClick={() => tapTone(i, tone)}
                  sx={{
                    flex: 'none',
                    width: TONE_BUTTON,
                    height: TONE_BUTTON,
                    borderRadius: 1,
                    fontSize: 24,
                    fontWeight: 700,
                    color: pressed ? colors.white : colors.primaryDark,
                    bgcolor: pressed ? colors.primaryDark : colors.successSurface,
                  }}
                >
                  {copy.test.toneMarks[tone]}
                </ButtonBase>
              );
            })}
          </Box>
        );
      })}
      <ButtonBase
        onClick={onUseKeyboard}
        sx={{
          alignSelf: 'center',
          gap: 0.75,
          px: 1.5,
          minHeight: TONE_BUTTON,
          borderRadius: 1,
          fontFamily: fonts.body,
          fontSize: 15,
          color: colors.textSecondary,
        }}
      >
        <KeyboardRoundedIcon fontSize="small" aria-hidden="true" />
        {copy.test.useKeyboard}
      </ButtonBase>
    </Box>
  );
};

export default TonePicker;
