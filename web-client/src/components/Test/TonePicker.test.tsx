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

const renderPicker = (taps: (Tone | null)[]) =>
  render(
    <TonePicker
      syllables={['ping', 'ren', 'qiu', 'se']}
      taps={taps}
      wrong={[]}
      onTap={vi.fn()}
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
