import { describe, it, expect } from 'vitest';
import { glyphOriginOf, glyphSectionOf, redirectsOf } from './fetch-glyph-sections';

// The sections are recorded wikitext of en.wiktionary.org.

describe('glyphOriginOf', () => {
  it('gives the simplification of a Han simp template, with a part that becomes nothing', () => {
    const section = [
      '{{Han etym}}',
      '{{Han compound|干|干|t2=trunk|ls=ic}}. Two trunks are of the same height.',
      '',
      'Also {{Han simp|開|f=門|t=&nbsp;}}.',
    ].join('\n');
    expect(glyphOriginOf(section).text.split('\n')).toContain('Also Simplified from 開 (門 → ∅).');
  });

  it('gives each replaced part of a Han simp template', () => {
    expect(glyphOriginOf('{{Han simp|讀|f=言|t=讠|f2=賣|t2=卖}}').text).toBe('Simplified from 讀 (言 → 讠 and 賣 → 卖)');
  });
});

describe('redirectsOf', () => {
  it('gives the target of each zh-see template of the Chinese entry, under any heading', () => {
    const page = [
      '==Chinese==',
      '',
      '===Etymology 1===',
      '{{zh-see|僅|sv}}',
      '',
      '===Etymology 2===',
      '{{zh-see|付|v}}',
      '',
      '==Japanese==',
      '{{ja-see|仔}}',
    ].join('\n');
    expect(redirectsOf(page)).toEqual(['僅', '付']);
  });

  it('gives no redirect for a page with no Chinese entry', () => {
    expect(redirectsOf('==Japanese==\n{{zh-see|變}}')).toEqual([]);
  });
});

describe('glyphSectionOf', () => {
  it('reads the first "Glyph 1" section when the page has no Glyph origin section', () => {
    const page = [
      '==Chinese==',
      '',
      '===Glyph 1===',
      '{{Han-glyphref|⿰丬𪧷|}}',
      '{{Han simp|將|f=爿|t=丬}}.',
      '',
      '====Definitions====',
      '{{zh-see|將|sv}}',
      '',
      '===Glyph 2===',
      '{{Han simp|將|f=爿|t=丬}} and alteration.',
    ].join('\n');
    expect(glyphOriginOf(glyphSectionOf(page)).text).toBe('Simplified from 將 (爿 → 丬).');
  });
});
