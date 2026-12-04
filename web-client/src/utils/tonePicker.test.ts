import { describe, it, expect } from 'vitest';
import { heardSyllables, toneAnswer, tonedText } from './tonePicker';

describe('heardSyllables', () => {
  it('gives the syllables of the characters without tones', () => {
    expect(heardSyllables('东西')).toEqual(['dong', 'xi']);
  });

  it('reads each digit as the number word the learner said', () => {
    expect(heardSyllables('3个')).toEqual(['san', 'ge']);
    expect(heardSyllables('10')).toEqual(['yi', 'ling']);
  });

  it('leaves out punctuation', () => {
    expect(heardSyllables('你好。')).toEqual(['ni', 'hao']);
  });

  it('keeps ü', () => {
    expect(heardSyllables('绿')).toEqual(['lü']);
  });
});

describe('toneAnswer', () => {
  it('writes the tones as numbers, with 0 for the neutral tone', () => {
    expect(toneAnswer(['dong', 'xi'], [1, 0])).toBe('dong1 xi0');
  });

  it('is empty while a syllable has no tone', () => {
    expect(toneAnswer(['dong', 'xi'], [1, null])).toBe('');
    expect(toneAnswer([], [])).toBe('');
  });
});

describe('tonedText', () => {
  it('keeps the tapped tones and leaves the others bare', () => {
    expect(tonedText(['dong', 'xi'], [1, null])).toBe('dong1 xi');
  });
});
