import { vi, describe, it, expect, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import TonePicker from './TonePicker';
import { copy } from '../../copy';
import { Tone } from '../../utils/tonePicker';

/** Each scrolled row, by its aria-label. */
let scrolled: string[];

beforeEach(() => {
  scrolled = [];
  Element.prototype.scrollIntoView = vi.fn(function (this: Element) {
    scrolled.push(this.getAttribute('aria-label') ?? '');
  });
});

const renderPicker = (taps: (Tone | null)[], onEditSyllable = vi.fn()) =>
  render(
    <TonePicker
      syllables={['ping', 'ren', 'qiu', 'se']}
      taps={taps}
      wrong={[]}
      onTap={vi.fn()}
      onEditSyllable={onEditSyllable}
      onUseKeyboard={vi.fn()}
    />,
  );

const tapRow = (row: string, tone: Tone) =>
  userEvent.click(
    within(screen.getByRole('group', { name: row })).getByRole('button', {
      name: copy.test.toneButton(tone),
    }),
  );

describe('TonePicker scroll', () => {
  it('brings the next row into view after a tap', async () => {
    renderPicker([null, null, null, null]);
    await tapRow('ping', 2);
    expect(scrolled).toEqual(['ren']);
  });

  it('skips the rows that already have a tone', async () => {
    renderPicker([null, 2, 1, null]);
    await tapRow('ping', 2);
    expect(scrolled).toEqual(['se']);
  });

  it('scrolls nothing when every later row has a tone', async () => {
    renderPicker([2, 2, 1, null]);
    await tapRow('se', 4);
    expect(scrolled).toEqual([]);
  });
});

describe('TonePicker syllable correction', () => {
  const openSyllable = (syllable: string) =>
    userEvent.click(screen.getByRole('button', { name: copy.test.editSyllable(syllable) }));
  const field = (syllable: string) =>
    screen.getByRole('textbox', { name: copy.test.editSyllable(syllable) });

  it('sends the corrected letters on Enter', async () => {
    const onEditSyllable = vi.fn();
    renderPicker([null, null, null, null], onEditSyllable);
    await openSyllable('ren');
    await userEvent.clear(field('ren'));
    await userEvent.type(field('ren'), 'leng{Enter}');
    expect(onEditSyllable).toHaveBeenCalledWith(1, 'leng');
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('sends the correction when the field loses focus', async () => {
    const onEditSyllable = vi.fn();
    renderPicker([null, null, null, null], onEditSyllable);
    await openSyllable('se');
    await userEvent.type(field('se'), 'n');
    await userEvent.click(document.body);
    expect(onEditSyllable).toHaveBeenCalledWith(3, 'sen');
  });

  it('sends nothing on Escape or when the letters are the same', async () => {
    const onEditSyllable = vi.fn();
    renderPicker([null, null, null, null], onEditSyllable);
    await openSyllable('qiu');
    await userEvent.type(field('qiu'), 'x{Escape}');
    await openSyllable('qiu');
    await userEvent.type(field('qiu'), '{Enter}');
    expect(onEditSyllable).not.toHaveBeenCalled();
  });
});
