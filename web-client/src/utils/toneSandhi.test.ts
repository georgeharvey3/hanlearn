import { describe, expect, it } from 'vitest';
import { sandhiAnswers } from './toneSandhi';
import { answerMatches } from './alternativeAnswers';

const accepts = (input: string, answer: string, chars: string) =>
  answerMatches(input, sandhiAnswers(answer, chars), 'pinyin');

describe('sandhiAnswers', () => {
  it('keeps the dictionary answer first', () => {
    expect(sandhiAnswers('gong1 bu4 ying4 qiu2', '供不應求')[0]).toBe('gong1 bu4 ying4 qiu2');
  });

  it('accepts 不 as bu2 before a 4th tone', () => {
    expect(accepts('gong1 bu2 ying4 qiu2', 'gong1 bu4 ying4 qiu2', '供不應求')).toBe(true);
    expect(accepts('gong1bu2ying4qiu2', 'gong1 bu4 ying4 qiu2', '供不应求')).toBe(true);
    expect(accepts('gong1 bu4 ying4 qiu2', 'gong1 bu4 ying4 qiu2', '供不应求')).toBe(true);
  });

  it('keeps 不 as bu4 before other tones', () => {
    expect(accepts('bu2 hao3', 'bu4 hao3', '不好')).toBe(false);
  });

  it('does not change a bu4 that is not 不', () => {
    expect(accepts('bu2 fen5', 'bu4 fen5', '部分')).toBe(false);
    expect(accepts('bu2 dui4', 'bu4 dui4', '部队')).toBe(false);
  });

  it('accepts the tones of 一', () => {
    expect(accepts('yi2 yang4', 'yi1 yang4', '一样')).toBe(true);
    expect(accepts('yi4 qi3', 'yi1 qi3', '一起')).toBe(true);
    expect(accepts('yi4 ban1', 'yi1 ban1', '一般')).toBe(true);
    expect(accepts('yi2 qi3', 'yi1 qi3', '一起')).toBe(false);
    expect(accepts('yi2 yuan4', 'yi1 yuan4', '医院')).toBe(false);
  });

  it('accepts a 3rd tone as a 2nd before a 3rd tone', () => {
    expect(accepts('ni2 hao3', 'ni3 hao3', '你好')).toBe(true);
    expect(accepts('ni3 hao2', 'ni3 hao3', '你好')).toBe(false);
    expect(accepts('zhan2 lan2 guan3', 'zhan3 lan3 guan3', '展览馆')).toBe(true);
    expect(accepts('zhan3 lan2 guan3', 'zhan3 lan3 guan3', '展览馆')).toBe(true);
  });

  it('applies the 3rd tone rule when the characters do not line up', () => {
    expect(accepts('ni2 hao3', 'ni3 hao3', null as unknown as string)).toBe(true);
  });
});
