import React, { useRef, useState } from 'react';
import { Box, ButtonBase, InputBase } from '@mui/material';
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
  /** Corrects the letters of one syllable; spaces split it, empty removes it. */
  onEditSyllable: (index: number, text: string) => void;
  onUseKeyboard: () => void;
}

// A tone button is a tap target during a session on a phone.
const TONE_BUTTON = 44;

/**
 * The tone picker of a spoken pinyin answer (#630): one row for each heard
 * syllable, with a button for each of the five tones. The recognizer gives
 * the syllables, and only the learner gives the tones. A tap on a syllable
 * opens it for a correction of its letters, so a misheard syllable does not
 * send the learner to the keyboard.
 */
const TonePicker: React.FC<TonePickerProps> = ({
  syllables,
  taps,
  wrong,
  onTap,
  onEditSyllable,
  onUseKeyboard,
}) => {
  const rows = useRef<(HTMLDivElement | null)[]>([]);
  // The syllable open for a correction, and its text so far.
  // The ref is read on blur: a browser may blur the field as Escape removes
  // it, and the correction is cancelled by then.
  const [editing, setEditingState] = useState<{ index: number; text: string } | null>(null);
  const editingRef = useRef(editing);
  const setEditing = (next: { index: number; text: string } | null) => {
    editingRef.current = next;
    setEditingState(next);
  };

  const commitEdit = () => {
    const edit = editingRef.current;
    if (edit === null) return;
    setEditing(null);
    if (edit.text.trim() !== syllables[edit.index]) {
      onEditSyllable(edit.index, edit.text);
    }
  };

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
            {editing?.index === i ? (
              <InputBase
                autoFocus
                value={editing.text}
                onChange={(e) => setEditing({ index: i, text: e.target.value })}
                onBlur={commitEdit}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    commitEdit();
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    setEditing(null);
                  }
                }}
                inputProps={{
                  'aria-label': copy.test.editSyllable(syllable),
                  autoCapitalize: 'none',
                  autoCorrect: 'off',
                  spellCheck: false,
                  enterKeyHint: 'done',
                }}
                sx={{
                  flex: 1,
                  minWidth: 0,
                  fontFamily: fonts.body,
                  fontSize: 20,
                  color: colors.text,
                  borderBottom: `2px solid ${colors.primaryDark}`,
                  '& input': { textAlign: 'center', p: 0 },
                }}
              />
            ) : (
              <ButtonBase
                aria-label={copy.test.editSyllable(syllable)}
                onClick={() => setEditing({ index: i, text: syllable })}
                sx={{
                  flex: 1,
                  minWidth: 0,
                  minHeight: TONE_BUTTON,
                  borderRadius: 1,
                  fontFamily: fonts.body,
                  fontSize: 20,
                  color: tap === null ? colors.textSecondary : colors.text,
                  textAlign: 'center',
                  // A dotted line says the syllable can be corrected.
                  textDecoration: 'underline dotted',
                  textDecorationColor: colors.borderStrong,
                  textUnderlineOffset: '6px',
                }}
              >
                {tap === null ? syllable : formatPinyin(`${syllable}${tap}`)}
              </ButtonBase>
            )}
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
