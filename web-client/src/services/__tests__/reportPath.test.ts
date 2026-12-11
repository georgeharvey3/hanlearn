/**
 * Every client report goes through `reportError`, which sets the `feature`
 * tag and reports a dropped request as a warning. This test fails when a
 * source file other than the two below calls `captureException` (#646).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { describe, it, expect } from 'vitest';

const srcDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const ALLOWED = new Set(['sentry.ts', 'services/errorReporting.ts']);

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === '__tests__' ? [] : sourceFiles(full);
    if (!/\.tsx?$/.test(entry.name) || /\.test\.tsx?$/.test(entry.name)) return [];
    return [full];
  });
}

describe('report path', () => {
  it('calls captureException only in sentry.ts and errorReporting.ts', () => {
    const offenders = sourceFiles(srcDir)
      .map((file) => path.relative(srcDir, file).split(path.sep).join('/'))
      .filter((file) => !ALLOWED.has(file))
      .filter((file) => /\bcaptureException\b/.test(readFileSync(path.join(srcDir, file), 'utf8')));

    expect(offenders).toEqual([]);
  });

  it('finds the source files', () => {
    expect(sourceFiles(srcDir).length).toBeGreaterThan(100);
  });
});
