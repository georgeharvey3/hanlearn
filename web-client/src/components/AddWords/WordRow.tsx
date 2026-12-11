import React, { useCallback, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, ButtonBase, IconButton } from '@mui/material';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import VolumeUpOutlinedIcon from '@mui/icons-material/VolumeUpOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';

import MeaningEditor from '../UI/MeaningEditor/MeaningEditor';
import { Overline, hanziSx } from '../Test/Study/parts';
import { copy } from '../../copy';
import { colors, fonts, levelInk } from '../../theme';
import { Word, WordList } from '../../types/models';
import { DIRECTION_LABELS, leechDirections } from '../../utils/directions';
import { BANK_LABELS } from '../../utils/scheduling';
import { formatRelativeDueDate } from '../../utils/formatRelativeDueDate';
import { isCovered, listIdsOf, removalDeletes } from '../../utils/wordBank';
import { CoverMark } from './BankStates';
import ListsMenu from './ListsMenu';
import { wordPath } from '../Navigation/navLinks';
import * as ttsService from '../../services/ttsService';
import { formatPinyin } from '../../utils/pinyinMarks';

interface Props {
  word: Word;
  charSet: 'simp' | 'trad';
  lists: WordList[];
  activeListId: string;
  open: boolean;
  onToggle: () => void;
  onMeaningChange: (id: number, meaning: string) => void;
  onSetLists: (word: Word, listIds: string[]) => void;
  onRemove: (word: Word) => void;
}

const rowSx = {
  width: '100%',
  minHeight: 64,
  boxSizing: 'border-box',
  py: 1.5,
  display: 'flex',
  alignItems: 'center',
  gap: 1.5,
  textAlign: 'left',
  fontFamily: fonts.body,
  color: colors.text,
} as const;

// The open row lifts off the page, a little wider than the closed rows.
const cardSx = {
  my: 1.5,
  mx: -1,
  p: 2,
  bgcolor: colors.card,
  borderRadius: 3,
  boxShadow: '0 2px 12px rgba(43, 38, 34, 0.10)',
} as const;

/** Five small squares, filled to the word's level in the level's ink. */
const LevelPips: React.FC<{ level: number; size?: number }> = ({ level, size = 6 }) => (
  <Box
    component="span"
    role="img"
    aria-label={BANK_LABELS[level] ?? BANK_LABELS[1]}
    sx={{ display: 'flex', gap: '2px' }}
  >
    {[1, 2, 3, 4, 5].map((i) => (
      <Box
        key={i}
        component="span"
        sx={{
          width: size,
          height: size,
          boxSizing: 'border-box',
          borderRadius: '1px',
          bgcolor: i <= level ? levelInk[level - 1] : colors.blankDay,
          border: i <= level ? 'none' : `1px solid ${colors.divider}`,
        }}
      />
    ))}
  </Box>
);

const LeechFlag: React.FC<{ children: React.ReactNode; size: number }> = ({ children, size }) => (
  <Box
    component="span"
    sx={{
      display: 'flex',
      alignItems: 'center',
      gap: 0.5,
      fontSize: size,
      fontWeight: 600,
      color: colors.warningText,
    }}
  >
    <WarningAmberRoundedIcon aria-hidden sx={{ fontSize: size + 2 }} />
    {children}
  </Box>
);

// The play, lists and remove buttons of the open card.
const squareSx = {
  width: 40,
  height: 40,
  flexShrink: 0,
  borderRadius: 2,
  border: `1px solid ${colors.borderStrong}`,
  color: colors.text,
} as const;

const openSx = {
  ml: 'auto',
  flexShrink: 0,
  height: 40,
  px: 2,
  borderRadius: 2,
  fontFamily: fonts.body,
  fontSize: 14,
  color: colors.white,
  bgcolor: colors.primaryDark,
  '&:hover': { bgcolor: colors.primaryDarkHover },
} as const;

/**
 * One word of the bank. A tap lifts it into a card: a large header with the
 * level and the due date, the meanings, the leech flag, and one row of
 * buttons (play, the lists dropdown, the word page and remove). A word due
 * soon shows grey blocks in place of its characters, pinyin and meaning until
 * a tap shows it.
 */
const WordRow: React.FC<Props> = ({
  word,
  charSet,
  lists,
  activeListId,
  open,
  onToggle,
  onMeaningChange,
  onSetLists,
  onRemove,
}) => {
  const [shown, setShown] = useState(false);
  const [playing, setPlaying] = useState(false);
  const covered = isCovered(word) && !shown;
  const level = word.level ?? 1;
  const levelName = BANK_LABELS[level] ?? BANK_LABELS[1];
  const label = word[charSet];
  // The directions the learner keeps failing to recall. The schedule is not
  // fixing these on its own, so the row names them and leaves what to do about
  // them to the learner. See docs/adr/0010-partial-demotion-and-leeches.md.
  const leeches = leechDirections(word);
  const activeList = lists.find((l) => l.id === activeListId);
  // Removal from one of several lists keeps the word, so the control names the
  // list. Otherwise it deletes the word, and the bank asks first.
  const removeLabel =
    activeList && !removalDeletes(word, activeListId)
      ? copy.wordBank.removeFrom(activeList.name)
      : copy.wordBank.remove;

  const play = useCallback(() => {
    setPlaying(true);
    ttsService.speak(label, { onEnd: () => setPlaying(false), onError: () => setPlaying(false) });
  }, [label]);

  const card = open && !covered;

  return (
    <Box sx={card ? cardSx : { borderBottom: `1px solid ${colors.divider}` }}>
      {card ? (
        <ButtonBase onClick={onToggle} aria-expanded sx={{ ...rowSx, py: 0, gap: 2 }}>
          <Box component="span" lang="zh" sx={hanziSx(48)}>
            {label}
          </Box>
          <Box
            component="span"
            sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 0.75 }}
          >
            <Box component="span" lang="zh-Latn" sx={{ fontSize: 18 }}>
              {formatPinyin(word.pinyin)}
            </Box>
            <Box
              component="span"
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                fontSize: 12,
                color: colors.textSecondary,
              }}
            >
              <LevelPips level={level} size={8} />
              {copy.wordBank.levelDue(
                levelName,
                word.due_date ? formatRelativeDueDate(word.due_date) : '',
              )}
            </Box>
          </Box>
          <ExpandMoreRoundedIcon
            aria-hidden
            sx={{ fontSize: 20, color: colors.textSecondary, transform: 'rotate(180deg)' }}
          />
        </ButtonBase>
      ) : covered ? (
        <ButtonBase onClick={() => setShown(true)} aria-label={copy.wordBank.showWord} sx={rowSx}>
          <Box component="span" sx={{ minWidth: 56, display: 'flex' }}>
            <CoverMark size={40} />
          </Box>
          <Box
            component="span"
            aria-hidden
            sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '2px' }}
          >
            <Box component="span" sx={{ fontSize: 15 }}>
              {copy.wordBank.dueSoon}
            </Box>
            <Box component="span" sx={{ fontSize: 13, color: colors.textSecondary }}>
              {copy.wordBank.tapToShow}
            </Box>
          </Box>
        </ButtonBase>
      ) : (
        <ButtonBase onClick={onToggle} aria-expanded={false} sx={rowSx}>
          <Box component="span" lang="zh" sx={hanziSx(28, { minWidth: 56 })}>
            {label}
          </Box>
          <Box
            component="span"
            sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}
          >
            <Box component="span" lang="zh-Latn" sx={{ fontSize: 15 }}>
              {formatPinyin(word.pinyin)}
            </Box>
            <Box
              component="span"
              sx={{
                fontSize: 13,
                color: colors.textSecondary,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {word.meaning}
            </Box>
            {leeches.length > 0 && <LeechFlag size={12}>{copy.wordBank.leech}</LeechFlag>}
          </Box>
          <Box
            component="span"
            sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 0.75 }}
          >
            {shown && (
              <Box component="span" sx={{ fontSize: 12, color: colors.textSecondary }}>
                {copy.wordBank.dueSoon}
              </Box>
            )}
            <LevelPips level={level} />
            <ExpandMoreRoundedIcon aria-hidden sx={{ fontSize: 18, color: colors.textSecondary }} />
          </Box>
        </ButtonBase>
      )}
      {card && (
        <Box sx={{ pt: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Box>
            <Overline sx={{ mb: 0.75 }}>{copy.wordBank.meanings}</Overline>
            <MeaningEditor
              value={word.meaning}
              onChange={(meaning) => onMeaningChange(word.id, meaning)}
              addLabel={copy.wordBank.meaning}
            />
          </Box>
          {leeches.length > 0 && (
            <LeechFlag size={13}>
              {copy.wordBank.leechDirections(leeches.map((d) => DIRECTION_LABELS[d]).join(', '))}
            </LeechFlag>
          )}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <IconButton
              onClick={play}
              disabled={playing}
              aria-label={copy.wordBank.play}
              sx={squareSx}
            >
              <VolumeUpOutlinedIcon />
            </IconButton>
            {lists.length > 1 && (
              <ListsMenu
                lists={lists}
                listIds={listIdsOf(word)}
                onSave={(listIds) => onSetLists(word, listIds)}
                buttonSx={squareSx}
              />
            )}
            {/* The row passes "shown", so a word that the learner uncovered here
                opens uncovered on its page. */}
            <ButtonBase
              component={RouterLink}
              to={{ pathname: wordPath(word.id), state: { shown } }}
              sx={openSx}
            >
              {copy.wordBank.openWordPage}
            </ButtonBase>
            <IconButton
              onClick={() => onRemove(word)}
              aria-label={removeLabel}
              sx={{ ...squareSx, color: colors.primaryLight }}
            >
              <DeleteOutlineRoundedIcon />
            </IconButton>
          </Box>
        </Box>
      )}
    </Box>
  );
};

export default WordRow;
