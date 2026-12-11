// PROTOTYPE: throwaway. Three redesigns of the open word row, switched by
// `?variant=` on the word bank. No `?variant=` (or `current`) shows the real
// WordRow. Pick a winner, fold it into WordRow.tsx, then delete this file.
import React, { useCallback, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, ButtonBase, Checkbox, IconButton, Menu, MenuItem } from '@mui/material';
import ArrowDropDownRoundedIcon from '@mui/icons-material/ArrowDropDownRounded';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import VolumeUpOutlinedIcon from '@mui/icons-material/VolumeUpOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';

import MeaningEditor from '../UI/MeaningEditor/MeaningEditor';
import { Overline, hanziSx } from '../Test/Study/parts';
import { copy } from '../../copy';
import { colors, fonts, levelInk } from '../../theme';
import { Word, WordList } from '../../types/models';
import { DIRECTION_LABELS, leechDirections } from '../../utils/directions';
import { BANK_LABELS } from '../../utils/scheduling';
import { formatRelativeDueDate } from '../../utils/formatRelativeDueDate';
import { isCovered, listIdsOf, removalDeletes } from '../../utils/wordBank';
import { Block } from './BankStates';
import { wordPath } from '../Navigation/navLinks';
import * as ttsService from '../../services/ttsService';
import { formatPinyin } from '../../utils/pinyinMarks';

export interface WordRowProps {
  word: Word;
  charSet: 'simp' | 'trad';
  lists: WordList[];
  activeListId: string;
  open: boolean;
  onToggle: () => void;
  onMeaningChange: (id: number, meaning: string) => void;
  onEditLists: (word: Word) => void;
  /** Variant C saves the lists from its dropdown, with no dialog. */
  onSetLists?: (word: Word, listIds: string[]) => void;
  onRemove: (word: Word) => void;
}

const t = copy.wordBank;

// ---------- shared bits (duplicated from WordRow on purpose) ----------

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

const LevelPips: React.FC<{ level: number; size?: number }> = ({ level, size = 6 }) => (
  <Box
    component="span"
    role="img"
    aria-label={BANK_LABELS[level]}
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

/** Everything a variant needs, derived once. */
const useRow = (p: WordRowProps) => {
  const [shown, setShown] = useState(false);
  const [playing, setPlaying] = useState(false);
  const { word, charSet, lists, activeListId } = p;
  const level = word.level ?? 1;
  const label = word[charSet];
  const listIds = listIdsOf(word);
  const activeList = lists.find((l) => l.id === activeListId);
  const play = useCallback(() => {
    setPlaying(true);
    ttsService.speak(label, { onEnd: () => setPlaying(false), onError: () => setPlaying(false) });
  }, [label]);
  return {
    shown,
    setShown,
    playing,
    play,
    covered: isCovered(word) && !shown,
    level,
    levelName: BANK_LABELS[level] ?? BANK_LABELS[1],
    due: word.due_date ? formatRelativeDueDate(word.due_date) : '',
    label,
    leeches: leechDirections(word),
    listNames: lists.filter((l) => listIds.includes(l.id)).map((l) => l.name),
    removeLabel:
      activeList && !removalDeletes(word, activeListId) ? t.removeFrom(activeList.name) : t.remove,
    detailsTo: { pathname: wordPath(word.id), state: { shown } },
  };
};

type Row = ReturnType<typeof useRow>;

const CoveredRow: React.FC<{ r: Row }> = ({ r }) => (
  <ButtonBase onClick={() => r.setShown(true)} aria-label={t.showWord} sx={rowSx}>
    <Block width={56} height={28} />
    <Box component="span" sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 1 }}>
      <Block width={72} height={12} />
      <Block width={140} height={10} />
    </Box>
    <Box component="span" aria-hidden sx={{ fontSize: 12, color: colors.textSecondary }}>
      {t.dueSoon}
    </Box>
  </ButtonBase>
);

/** The closed row, as today. `hideMeaning` drops the one-line meaning while open. */
const Header: React.FC<{ p: WordRowProps; r: Row; hideMeaning?: boolean }> = ({
  p,
  r,
  hideMeaning,
}) => (
  <ButtonBase onClick={p.onToggle} aria-expanded={p.open} sx={rowSx}>
    <Box component="span" lang="zh" sx={hanziSx(28, { minWidth: 56 })}>
      {r.label}
    </Box>
    <Box
      component="span"
      sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}
    >
      <Box component="span" lang="zh-Latn" sx={{ fontSize: 15 }}>
        {formatPinyin(p.word.pinyin)}
      </Box>
      {!(hideMeaning && p.open) && (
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
          {p.word.meaning}
        </Box>
      )}
      {r.leeches.length > 0 && !p.open && <LeechFlag size={12}>{t.leech}</LeechFlag>}
    </Box>
    <Box
      component="span"
      sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 0.75 }}
    >
      <LevelPips level={r.level} />
      <ExpandMoreRoundedIcon
        aria-hidden
        sx={{
          fontSize: 18,
          color: colors.textSecondary,
          transform: p.open ? 'rotate(180deg)' : 'none',
        }}
      />
    </Box>
  </ButtonBase>
);

const Meanings: React.FC<{ p: WordRowProps }> = ({ p }) => (
  <MeaningEditor
    value={p.word.meaning}
    onChange={(m) => p.onMeaningChange(p.word.id, m)}
    addLabel={t.meaning}
  />
);

const LeechLine: React.FC<{ r: Row }> = ({ r }) =>
  r.leeches.length > 0 ? (
    <LeechFlag size={13}>
      {t.leechDirections(r.leeches.map((d) => DIRECTION_LABELS[d]).join(', '))}
    </LeechFlag>
  ) : null;

// ---------- A: Toolbar ----------
// Status as quiet text, the meanings, then one row of equal-weight text
// actions. No bordered boxes, no overline, Remove shrinks to an icon at the end.

const toolSx = {
  height: 40,
  px: 1,
  gap: 0.75,
  borderRadius: 1,
  fontFamily: fonts.body,
  fontSize: 14,
  color: colors.text,
  '&:hover': { bgcolor: colors.skeleton },
} as const;

export const VariantA: React.FC<WordRowProps> = (p) => {
  const r = useRow(p);
  return (
    <Box sx={{ borderBottom: `1px solid ${colors.divider}` }}>
      {r.covered ? <CoveredRow r={r} /> : <Header p={p} r={r} hideMeaning />}
      {p.open && !r.covered && (
        <Box sx={{ pb: 1, pl: '68px', display: 'flex', flexDirection: 'column', gap: 1.25 }}>
          <Box sx={{ mt: -1, textAlign: 'left', fontSize: 13, color: colors.textSecondary }}>
            {t.levelDue(r.levelName, r.due)}
          </Box>
          <Meanings p={p} />
          <LeechLine r={r} />
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.5,
              ml: '-8px',
              pt: 0.5,
              borderTop: `1px dashed ${colors.divider}`,
              flexWrap: 'nowrap',
            }}
          >
            <ButtonBase onClick={r.play} disabled={r.playing} sx={toolSx}>
              <VolumeUpOutlinedIcon sx={{ fontSize: 18 }} />
              {t.play}
            </ButtonBase>
            {p.lists.length > 1 && (
              <ButtonBase
                onClick={() => p.onEditLists(p.word)}
                sx={{ ...toolSx, minWidth: 0, flexShrink: 1 }}
              >
                <FolderOutlinedIcon sx={{ fontSize: 18 }} />
                <Box
                  component="span"
                  sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                >
                  {r.listNames.join(', ')}
                </Box>
              </ButtonBase>
            )}
            <ButtonBase component={RouterLink} to={r.detailsTo} sx={toolSx}>
              <OpenInNewRoundedIcon sx={{ fontSize: 18 }} />
              {t.details}
            </ButtonBase>
            <Box sx={{ flex: 1 }} />
            <IconButton
              onClick={() => p.onRemove(p.word)}
              aria-label={r.removeLabel}
              sx={{ width: 40, height: 40, color: colors.primaryLight }}
            >
              <DeleteOutlineRoundedIcon />
            </IconButton>
          </Box>
        </Box>
      )}
    </Box>
  );
};

// ---------- B: Settings rows ----------
// The open row drops into an inset panel of label/value rows, like a settings
// screen. Every fact and action is one full-width tap target; Remove is the
// last row, centred and red.

const SettingRow: React.FC<{
  label: string;
  children?: React.ReactNode;
  onClick?: () => void;
  to?: object;
  last?: boolean;
}> = ({ label, children, onClick, to, last }) => {
  const tappable = !!(onClick || to);
  const inner = (
    <>
      <Box component="span" sx={{ flex: 1, fontSize: 14 }}>
        {label}
      </Box>
      <Box
        component="span"
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          fontSize: 14,
          color: colors.textSecondary,
        }}
      >
        {children}
      </Box>
      {tappable && <ChevronRightRoundedIcon sx={{ fontSize: 20, color: colors.textSecondary }} />}
    </>
  );
  const sx = {
    width: '100%',
    minHeight: 48,
    px: 2,
    display: 'flex',
    alignItems: 'center',
    gap: 1,
    textAlign: 'left',
    fontFamily: fonts.body,
    color: colors.text,
    borderBottom: last ? 'none' : `1px solid ${colors.divider}`,
    boxSizing: 'border-box',
  } as const;
  if (to)
    return (
      <ButtonBase component={RouterLink} to={to} sx={sx}>
        {inner}
      </ButtonBase>
    );
  if (onClick)
    return (
      <ButtonBase onClick={onClick} sx={sx}>
        {inner}
      </ButtonBase>
    );
  return <Box sx={sx}>{inner}</Box>;
};

export const VariantB: React.FC<WordRowProps> = (p) => {
  const r = useRow(p);
  return (
    <Box sx={{ borderBottom: `1px solid ${colors.divider}` }}>
      {r.covered ? <CoveredRow r={r} /> : <Header p={p} r={r} hideMeaning />}
      {p.open && !r.covered && (
        <Box sx={{ pb: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
            <IconButton
              onClick={r.play}
              disabled={r.playing}
              aria-label={t.play}
              sx={{
                width: 44,
                height: 44,
                border: `1px solid ${colors.borderStrong}`,
                color: colors.text,
                flexShrink: 0,
              }}
            >
              <VolumeUpOutlinedIcon />
            </IconButton>
            <Box sx={{ flex: 1, pt: '6px' }}>
              <Meanings p={p} />
            </Box>
          </Box>
          <LeechLine r={r} />
          <Box
            sx={{
              bgcolor: colors.card,
              border: `1px solid ${colors.divider}`,
              borderRadius: 2,
              overflow: 'hidden',
            }}
          >
            <SettingRow label={t.proto.level}>
              {r.levelName}
              <LevelPips level={r.level} size={8} />
            </SettingRow>
            {r.due && <SettingRow label={t.proto.due}>{r.due}</SettingRow>}
            {p.lists.length > 1 && (
              <SettingRow label={t.proto.lists} onClick={() => p.onEditLists(p.word)}>
                {r.listNames.join(', ')}
              </SettingRow>
            )}
            <SettingRow label={t.details} to={r.detailsTo} last />
          </Box>
          <ButtonBase
            onClick={() => p.onRemove(p.word)}
            sx={{
              height: 44,
              borderRadius: 2,
              border: `1px solid ${colors.divider}`,
              bgcolor: colors.card,
              fontFamily: fonts.body,
              fontSize: 14,
              fontWeight: 600,
              color: colors.primaryLight,
            }}
          >
            {r.removeLabel}
          </ButtonBase>
        </Box>
      )}
    </Box>
  );
};

// ---------- C: Card + menu ----------
// The open row lifts into a card with a big header: hanzi, pinyin with play
// beside it, the level as a labelled pip bar. One primary action (Details),
// and the rare ones (lists, remove) behind a "more" menu.

const squareSx = {
  width: 40,
  height: 40,
  flexShrink: 0,
  borderRadius: 2,
  border: `1px solid ${colors.borderStrong}`,
  color: colors.text,
} as const;

/**
 * The lists of the word as a dropdown of check boxes, in place of the dialog.
 * A tap changes the selection only. The menu saves once, when it closes, so a
 * learner who ticks three lists gets one write and one toast. Every word is in
 * at least one list, so the last box stays ticked.
 */
const ListsDropdown: React.FC<{ p: WordRowProps; names: string[] }> = ({ p, names }) => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [checked, setChecked] = useState<string[]>([]);
  const open = (e: React.MouseEvent<HTMLElement>) => {
    setChecked(listIdsOf(p.word));
    setAnchor(e.currentTarget);
  };
  const close = () => {
    setAnchor(null);
    const before = listIdsOf(p.word);
    const after = p.lists.map((l) => l.id).filter((id) => checked.includes(id));
    const same = before.length === after.length && after.every((id) => before.includes(id));
    if (!same) p.onSetLists?.(p.word, after);
  };
  const toggle = (id: string) =>
    setChecked((ids) => (ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]));
  return (
    <>
      <ButtonBase
        onClick={open}
        aria-label={t.editLists}
        aria-haspopup="menu"
        aria-expanded={!!anchor}
        sx={{
          ...squareSx,
          width: 'auto',
          minWidth: 0,
          flexShrink: 1,
          pl: 1.25,
          pr: 0.5,
          gap: 0.75,
          fontFamily: fonts.body,
          fontSize: 14,
        }}
      >
        <FolderOutlinedIcon sx={{ fontSize: 18, flexShrink: 0 }} />
        <Box
          component="span"
          sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
        >
          {names.join(', ')}
        </Box>
        <ArrowDropDownRoundedIcon
          sx={{ flexShrink: 0, transform: anchor ? 'rotate(180deg)' : 'none' }}
        />
      </ButtonBase>
      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={close}
        slotProps={{ paper: { sx: { minWidth: 200, borderRadius: 2 } } }}
      >
        {p.lists.map((list) => {
          const on = checked.includes(list.id);
          const locked = on && checked.length === 1;
          return (
            <MenuItem
              key={list.id}
              role="menuitemcheckbox"
              aria-checked={on}
              disabled={locked}
              onClick={() => toggle(list.id)}
              sx={{ fontFamily: fonts.body, fontSize: 15, minHeight: 44, pl: 0.5, pr: 2 }}
            >
              <Checkbox checked={on} tabIndex={-1} disableRipple size="small" />
              {list.name}
            </MenuItem>
          );
        })}
      </Menu>
    </>
  );
};

export const VariantC: React.FC<WordRowProps> = (p) => {
  const r = useRow(p);
  if (r.covered || !p.open) {
    return (
      <Box sx={{ borderBottom: `1px solid ${colors.divider}` }}>
        {r.covered ? <CoveredRow r={r} /> : <Header p={p} r={r} />}
      </Box>
    );
  }
  return (
    <Box
      sx={{
        my: 1.5,
        mx: -1,
        p: 2,
        bgcolor: colors.card,
        borderRadius: 3,
        boxShadow: '0 2px 12px rgba(43,38,34,0.10)',
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
      }}
    >
      <ButtonBase
        onClick={p.onToggle}
        aria-expanded
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          textAlign: 'left',
          fontFamily: fonts.body,
          color: colors.text,
        }}
      >
        <Box component="span" lang="zh" sx={hanziSx(48)}>
          {r.label}
        </Box>
        <Box component="span" sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 0.75 }}>
          <Box component="span" lang="zh-Latn" sx={{ fontSize: 18 }}>
            {formatPinyin(p.word.pinyin)}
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
            <LevelPips level={r.level} size={8} />
            {t.levelDue(r.levelName, r.due)}
          </Box>
        </Box>
        <ExpandMoreRoundedIcon
          aria-hidden
          sx={{ fontSize: 20, color: colors.textSecondary, transform: 'rotate(180deg)' }}
        />
      </ButtonBase>
      <Box>
        <Overline sx={{ mb: 0.75 }}>{t.proto.meanings}</Overline>
        <Meanings p={p} />
      </Box>
      <LeechLine r={r} />
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <IconButton onClick={r.play} disabled={r.playing} aria-label={t.play} sx={squareSx}>
          <VolumeUpOutlinedIcon />
        </IconButton>
        {p.lists.length > 1 && <ListsDropdown p={p} names={r.listNames} />}
        <Button
          component={RouterLink}
          to={r.detailsTo}
          variant="contained"
          disableElevation
          sx={{
            ml: 'auto',
            flexShrink: 0,
            height: 40,
            px: 2,
            borderRadius: 2,
            textTransform: 'none',
            fontFamily: fonts.body,
            fontSize: 14,
            bgcolor: colors.primaryDark,
            color: colors.white,
          }}
        >
          {t.proto.open}
        </Button>
        <IconButton
          onClick={() => p.onRemove(p.word)}
          aria-label={r.removeLabel}
          sx={{ ...squareSx, color: colors.primaryLight }}
        >
          <DeleteOutlineRoundedIcon />
        </IconButton>
      </Box>
    </Box>
  );
};

export const WORD_ROW_VARIANTS = ['current', 'A', 'B', 'C'];
export const WORD_ROW_VARIANT_NAMES: Record<string, string> = t.proto.names;
