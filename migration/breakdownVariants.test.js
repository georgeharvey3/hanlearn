import { describe, it, expect } from 'vitest';
import { variantsOf } from './breakdownVariants';

const withBreakdown = new Set(['為', '为', '五']);
const has = (char) => withBreakdown.has(char);
const entry = (trad, simp, meaning) => ({ trad, simp, meaning });

describe('variantsOf', () => {
  it('gives a variant with no breakdown the standard form that its gloss names', () => {
    expect(variantsOf([entry('爲', '为', 'variant of 為|为[wei2]')], has)).toEqual({ 爲: '為' });
  });

  it('reads any kind of variant gloss', () => {
    expect(variantsOf([entry('㐅', '㐅', 'old variant of 五[wu3]')], has)).toEqual({ 㐅: '五' });
  });

  it('leaves out a form that has a breakdown of its own', () => {
    expect(variantsOf([entry('為', '为', 'variant of 為|为[wei2]')], has)).toEqual({});
  });

  it('leaves out a standard form with no breakdown, or a word', () => {
    expect(
      variantsOf(
        [entry('㑺', '㑺', 'variant of 俊[jun4]'), entry('爲', '为', 'variant of 為何|为何[wei4 he2]')],
        has,
      ),
    ).toEqual({});
  });

  it('leaves out a variant of more than one character', () => {
    expect(variantsOf([entry('爲何', '为何', 'variant of 為|为[wei2]')], has)).toEqual({});
  });

  it('keeps the first standard form of a variant with two glosses', () => {
    expect(
      variantsOf([entry('爲', '为', 'variant of 為|为[wei2]'), entry('爲', '为', 'variant of 五[wu3]')], has),
    ).toEqual({ 爲: '為' });
  });
});
