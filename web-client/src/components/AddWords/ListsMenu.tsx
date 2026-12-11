import React, { useState } from 'react';
import { Box, ButtonBase, Checkbox, Menu, MenuItem, SxProps, Theme } from '@mui/material';
import ArrowDropDownRoundedIcon from '@mui/icons-material/ArrowDropDownRounded';
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined';

import { copy } from '../../copy';
import { fonts } from '../../theme';
import { WordList } from '../../types/models';

interface Props {
  lists: WordList[];
  /** The lists that hold the word now. */
  listIds: string[];
  onSave: (listIds: string[]) => void;
  /** The look of the button, so it matches the other buttons of its row. */
  buttonSx: SxProps<Theme>;
}

const sameSet = (a: string[], b: string[]) =>
  a.length === b.length && a.every((id) => b.includes(id));

/**
 * The lists of a word, as a dropdown of check boxes under a button that names
 * them. A tap changes the selection only. The menu saves once, when it closes,
 * so a learner who ticks three lists gets one write and one toast. Every word
 * is in at least one list, so the last ticked box is locked.
 */
const ListsMenu: React.FC<Props> = ({ lists, listIds, onSave, buttonSx }) => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [checked, setChecked] = useState<string[]>(listIds);
  const names = lists.filter((l) => listIds.includes(l.id)).map((l) => l.name);

  const open = (e: React.MouseEvent<HTMLElement>) => {
    setChecked(listIds);
    setAnchor(e.currentTarget);
  };
  const close = () => {
    setAnchor(null);
    const next = lists.map((l) => l.id).filter((id) => checked.includes(id));
    if (!sameSet(next, listIds)) onSave(next);
  };
  const toggle = (id: string) =>
    setChecked((ids) => (ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]));

  return (
    <>
      <ButtonBase
        onClick={open}
        aria-label={copy.wordBank.editLists}
        aria-haspopup="menu"
        aria-expanded={!!anchor}
        sx={[
          ...(Array.isArray(buttonSx) ? buttonSx : [buttonSx]),
          {
            width: 'auto',
            minWidth: 0,
            flexShrink: 1,
            pl: 1.25,
            pr: 0.5,
            gap: 0.75,
            fontFamily: fonts.body,
            fontSize: 14,
          },
        ]}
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
        {lists.map((list) => {
          const on = checked.includes(list.id);
          return (
            <MenuItem
              key={list.id}
              role="menuitemcheckbox"
              aria-checked={on}
              disabled={on && checked.length === 1}
              onClick={() => toggle(list.id)}
              sx={{ fontFamily: fonts.body, fontSize: 15, minHeight: 44, pl: 0.5, pr: 2 }}
            >
              {/* The menu item carries the state, so the box is only a picture of it. */}
              <Checkbox
                checked={on}
                tabIndex={-1}
                disableRipple
                size="small"
                inputProps={{ 'aria-hidden': true }}
              />
              {list.name}
            </MenuItem>
          );
        })}
      </Menu>
    </>
  );
};

export default ListsMenu;
