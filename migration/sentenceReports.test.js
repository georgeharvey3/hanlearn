import { describe, it, expect } from 'vitest';
import {
  applyTriage,
  formatBlockedDistractors,
  formatHandled,
  openReports,
  refillWords,
  reportRows,
} from './sentenceReports';

const report = (sentenceId, reportedAt, overrides = {}) => ({
  sentenceId,
  word: '贩卖',
  stage: 'write',
  sentence: '句子。',
  english: 'English',
  reportedAt,
  ...overrides,
});

describe('the report rows', () => {
  it('groups the reports of one sentence, and of one option apart, the most reported first', () => {
    const rows = reportRows([
      report('a', '2026-12-01T00:00:00.000Z'),
      report('b', '2026-12-02T00:00:00.000Z'),
      report('b', '2026-12-03T00:00:00.000Z', { stage: 'read' }),
      report('b', '2026-12-04T00:00:00.000Z', { stage: 'option', distractorId: 'x' }),
    ]);
    expect(rows.map((row) => [row.sentenceId, row.distractorId, row.reports, row.stages, row.lastReported])).toEqual([
      ['b', '', 2, 'read write', '2026-12-03T00:00:00.000Z'],
      ['a', '', 1, 'write', '2026-12-01T00:00:00.000Z'],
      ['b', 'x', 1, 'option', '2026-12-04T00:00:00.000Z'],
    ]);
  });

  it('reads a Firestore timestamp', () => {
    const at = { toDate: () => new Date('2026-12-05T00:00:00.000Z') };
    expect(reportRows([report('a', at)])[0].lastReported).toBe('2026-12-05T00:00:00.000Z');
  });
});

describe('the open reports', () => {
  const rows = reportRows([
    report('a', '2026-12-01T00:00:00.000Z'),
    report('b', '2026-12-10T00:00:00.000Z'),
    report('c', '2026-12-01T00:00:00.000Z'),
  ]);

  it('leaves out a handled report, and opens one reported again after its triage', () => {
    const handled = {
      a: { action: 'keep', reason: 'fine', at: '2026-12-05T00:00:00.000Z' },
      b: { action: 'keep', reason: 'fine', at: '2026-12-05T00:00:00.000Z' },
    };
    expect(openReports(rows, handled).map((row) => row.sentenceId)).toEqual(['b', 'c']);
  });
});

describe('a finished triage', () => {
  const line = (sentenceId, overrides = {}) => ({
    sentenceId,
    word: '贩卖',
    source: 'tatoeba',
    built: true,
    simp: `${sentenceId}的句子。`,
    ...overrides,
  });
  const base = {
    handled: {},
    blocked: [],
    generated: [{ sourceId: 'g', simp: 'g的句子。' }, { sourceId: 'h', simp: 'h的句子。' }],
    blockedDistractors: [],
    now: '2026-12-13T00:00:00.000Z',
  };

  it('blocks a Tatoeba sentence or credit, removes a generated sentence, and blocks an option', () => {
    const result = applyTriage({
      ...base,
      batch: [
        line('t', { action: 'sentence', reason: 'literary' }),
        line('u', { action: 'credit', reason: 'wrong sense' }),
        line('g', { source: 'generated', action: 'sentence', reason: 'wrong English' }),
        line('v', { distractorId: 'w', action: 'option', reason: 'also true' }),
        line('k', { action: 'keep', reason: 'fine' }),
      ],
    });
    expect(result.problems).toEqual([]);
    expect(result.blocked).toEqual([
      { id: 't', reason: 'literary', simp: 't的句子。' },
      { id: 'u', word: '贩卖', reason: 'wrong sense', simp: 'u的句子。' },
    ]);
    expect(result.generated.map((record) => record.sourceId)).toEqual(['h']);
    expect(result.blockedDistractors).toEqual([{ id: 'v', distractor: 'w', reason: 'also true' }]);
    expect(Object.keys(result.handled).sort()).toEqual(['g', 'k', 't', 'u', 'v-w']);
    expect(result.handled.t).toEqual({ action: 'sentence', reason: 'literary', at: '2026-12-13T00:00:00.000Z' });
  });

  it('keeps a sentence that the build no longer ships when the line gives no action', () => {
    const result = applyTriage({ ...base, batch: [line('t', { built: false })] });
    expect(result.problems).toEqual([]);
    expect(result.handled.t.action).toBe('keep');
  });

  it('gives a problem for a missing action or reason, and for a block that cannot apply', () => {
    const result = applyTriage({
      ...base,
      batch: [
        line('a'),
        line('b', { action: 'sentence' }),
        line('c', { action: 'option', reason: 'r' }),
        line('d', { source: 'generated', action: 'credit', reason: 'r' }),
        line('e', { built: false, action: 'sentence', reason: 'r' }),
      ],
    });
    expect(result.problems).toHaveLength(5);
    expect(result.handled).toEqual({});
  });

  it('adds a block that is already in the list only once', () => {
    const result = applyTriage({
      ...base,
      blocked: [{ id: 't', reason: 'old', simp: 't的句子。' }],
      batch: [line('t', { action: 'sentence', reason: 'new' })],
    });
    expect(result.blocked).toHaveLength(1);
  });
});

describe('the refill words', () => {
  it('gives the words that lost a sentence and are now below the target', () => {
    const before = { 贩卖: 3, 书: 4, 看: 2, 走: 3 };
    const after = { 贩卖: 2, 书: 3, 看: 2 };
    expect(refillWords(before, after, 3)).toEqual(['贩卖', '走']);
  });
});

describe('the formats', () => {
  it('writes one line for each report and each pair', () => {
    expect(formatHandled({})).toBe('{\n  "reports": {}\n}\n');
    expect(formatHandled({ b: { action: 'keep' }, a: { action: 'keep' } })).toBe(
      '{\n  "reports": {\n    "a": {"action":"keep"},\n    "b": {"action":"keep"}\n  }\n}\n',
    );
    expect(formatBlockedDistractors([])).toBe('{\n  "entries": []\n}\n');
  });
});
