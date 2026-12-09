import { describe, it, expect } from 'vitest';

import {
  checkTones,
  dropNeutralTone,
  formatPinyin,
  getPinyinStyle,
  sentencePinyin,
  setPinyinStyle,
  toneMarks,
  toneNumbers,
} from './pinyinMarks';

describe('sentencePinyin', () => {
  it('reads 苹果 as píng guǒ', () => {
    expect(sentencePinyin('我的苹果没了。')).toBe('wǒ de píng guǒ méi le。');
  });

  it('gives 们 and 吗 the neutral tone', () => {
    expect(sentencePinyin('他们会来吗？')).toBe('tā men huì lái ma？');
  });

  it('puts no space at either side of a full-width mark', () => {
    expect(sentencePinyin('你好，我叫小李。')).toBe('nǐ hǎo，wǒ jiào xiǎo lǐ。');
    expect(sentencePinyin('《红楼梦》很长。')).toBe('《hóng lóu mèng》hěn cháng。');
    expect(sentencePinyin('他（我哥哥）来了。')).toBe('tā（wǒ gē ge）lái le。');
  });

  it('puts no space inside curly quotes or before an ellipsis', () => {
    expect(sentencePinyin('他说：“你好。”')).toBe('tā shuō：“nǐ hǎo。”');
    expect(sentencePinyin('我想……算了。')).toBe('wǒ xiǎng……suàn le。');
  });

  it('puts no space before a closing ASCII mark or after an opening one', () => {
    expect(sentencePinyin('没了.')).toBe('méi le.');
    expect(sentencePinyin('他(我哥哥)来了!')).toBe('tā (wǒ gē ge) lái le!');
  });

  it('keeps one space around Latin text', () => {
    expect(sentencePinyin('我在 Google 工作。')).toBe('wǒ zài Google gōng zuò。');
  });
});

describe('toneMarks', () => {
  it('writes the marks of numbered pinyin', () => {
    expect(toneMarks('tu2 shu1 guan3')).toBe('tú shū guǎn');
  });

  it('drops the 5 of a neutral tone', () => {
    expect(toneMarks('peng2 you5')).toBe('péng you');
  });

  it('drops the 0 of a neutral tone', () => {
    expect(toneMarks('peng2 you0')).toBe('péng you');
  });

  it("reads CC-CEDICT's u: as ü", () => {
    expect(toneMarks('nu:3 er2')).toBe('nǚ ér');
  });
});

describe('dropNeutralTone', () => {
  it('removes a 0 or a 5 that follows a syllable', () => {
    expect(dropNeutralTone('peng2 you0 de5 ma')).toBe('peng2 you de ma');
  });

  it('keeps a 0 or a 5 that does not follow a letter', () => {
    expect(dropNeutralTone('50 ge4')).toBe('50 ge4');
  });
});

describe('checkTones', () => {
  it('marks the syllable with the wrong tone', () => {
    expect(checkTones('tu2 shu1 guan4', 'tu2 shu1 guan3')).toEqual([
      { syllable: 'tu2', wrongTone: false },
      { syllable: 'shu1', wrongTone: false },
      { syllable: 'guan4', wrongTone: true },
    ]);
  });

  it('reads a 0 as the neutral tone of its syllable', () => {
    expect(checkTones('peng3you0', 'peng2 you5')).toEqual([
      { syllable: 'peng3', wrongTone: true },
      { syllable: 'you0', wrongTone: false },
    ]);
  });

  it('marks a full tone on a neutral syllable', () => {
    expect(checkTones('dong1 xi1', 'dong1 xi5').map((s) => s.wrongTone)).toEqual([false, true]);
  });

  it('reads an attempt typed without spaces', () => {
    expect(checkTones('peng3you', 'peng2 you5').map((s) => s.wrongTone)).toEqual([true, false]);
  });
});

describe('toneNumbers', () => {
  it('numbers each syllable of a word, and leaves a neutral tone bare', () => {
    expect(toneNumbers('wǒ de péngyou')).toBe('wo3 de peng2you');
    expect(toneNumbers('Zhōngguó')).toBe('Zhong1guo2');
  });

  it('keeps ü, punctuation and words that are not pinyin', () => {
    expect(toneNumbers('lǜ “nǚ”, iPhone hěn guì.')).toBe('lü4 “nü3”, iPhone hen3 gui4.');
  });

  it('drops the apostrophe that the numbers make needless', () => {
    expect(toneNumbers("Xī'ān")).toBe('Xi1an1');
  });

  it('keeps an erhua r on its syllable', () => {
    expect(toneNumbers('yīdiǎnr')).toBe('yi1dianr3');
  });
});

describe('formatPinyin', () => {
  it('writes numbered pinyin in marks or numbers', () => {
    expect(formatPinyin('lu:4 peng2 you5', 'marks')).toBe('lǜ péng you');
    expect(formatPinyin('lu:4 peng2 you5', 'numbers')).toBe('lü4 peng2 you');
  });

  it('writes marked pinyin in marks or numbers', () => {
    expect(formatPinyin('tú shū guǎn', 'marks')).toBe('tú shū guǎn');
    expect(formatPinyin('tú shū guǎn', 'numbers')).toBe('tu2 shu1 guan3');
  });

  it('reads the setting, marks by default', () => {
    localStorage.removeItem('pinyinStyle');
    expect(getPinyinStyle()).toBe('marks');
    expect(formatPinyin('ni3 hao3')).toBe('nǐ hǎo');
    setPinyinStyle('numbers');
    expect(formatPinyin('nǐ hǎo')).toBe('ni3 hao3');
    localStorage.removeItem('pinyinStyle');
  });
});
