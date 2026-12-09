import { describe, expect, it } from 'vitest';
import { Breakdown } from '../../services/breakdownService';
import { glossText } from './charHint';

describe('glossText', () => {
  it('gives the labels of the bottom parts, in stroke order', () => {
    // 釐: 𠩺 (no label: 未 攵 厂) + 里
    const breakdown: Breakdown = {
      c: '釐',
      p: [
        {
          c: '𠩺',
          s: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
          l: null,
          p: [
            { c: '未', s: [2, 3, 4, 5, 6], l: 'not yet' },
            { c: '攵', s: [7, 8, 9, 10], l: 'strike' },
            { c: '厂', s: [0, 1], l: 'cliff' },
          ],
        },
        { c: '里', s: [11, 12, 13, 14, 15, 16, 17], l: 'village' },
      ],
    };
    expect(glossText(breakdown)).toBe('cliff + not yet + strike + village');
  });

  it('goes down every level', () => {
    const breakdown: Breakdown = {
      c: 'X',
      p: [
        {
          c: 'A',
          s: [0, 1, 2],
          l: 'a',
          p: [
            { c: 'B', s: [0], l: 'b' },
            {
              c: 'C',
              s: [1, 2],
              l: 'c',
              p: [
                { c: 'D', s: [1], l: 'd' },
                { c: 'E', s: [2], l: 'e' },
              ],
            },
          ],
        },
      ],
    };
    expect(glossText(breakdown)).toBe('b + d + e');
  });

  it('gives the label of a split part when nothing below it has one', () => {
    const breakdown: Breakdown = {
      c: 'X',
      p: [
        {
          c: 'A',
          s: [0, 1],
          l: 'a',
          p: [
            { c: null, s: [0], l: null },
            { c: null, s: [1], l: null },
          ],
        },
        { c: 'B', s: [2], l: 'b' },
      ],
    };
    expect(glossText(breakdown)).toBe('a + b');
  });

  it('is null when no part has a label', () => {
    expect(glossText({ c: 'X', p: [{ c: null, s: [0], l: null }] })).toBeNull();
    expect(glossText({ c: 'X', p: null })).toBeNull();
  });
});
