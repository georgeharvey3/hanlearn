import { vi, describe, it, expect, beforeEach } from 'vitest';

const { mockStartSpan, mockLogEvent } = vi.hoisted(() => {
  const mockStartSpan = vi.fn((_options: unknown, callback: () => unknown) => callback());
  const mockLogEvent = vi.fn();
  return { mockStartSpan, mockLogEvent };
});

vi.mock('@sentry/react', () => ({
  startSpan: mockStartSpan,
}));

vi.mock('firebase/analytics', () => ({
  logEvent: mockLogEvent,
}));

vi.mock('web-vitals', () => ({
  onLCP: vi.fn(),
  onINP: vi.fn(),
  onCLS: vi.fn(),
}));

vi.mock('../../firebase/config', () => ({
  analytics: null,
}));

import { traceAsync, initPerformanceMonitoring } from '../performanceService';
import { onLCP, onINP, onCLS } from 'web-vitals';

describe('performanceService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('initPerformanceMonitoring', () => {
    it('registers Web Vitals observers', () => {
      initPerformanceMonitoring();
      expect(onLCP).toHaveBeenCalledWith(expect.any(Function));
      expect(onINP).toHaveBeenCalledWith(expect.any(Function));
      expect(onCLS).toHaveBeenCalledWith(expect.any(Function));
    });
  });

  describe('traceAsync', () => {
    it('runs the function in a Sentry span of the given name', async () => {
      const fn = vi.fn().mockResolvedValue('result');
      const result = await traceAsync('dictionary_search', fn);
      expect(result).toBe('result');
      expect(fn).toHaveBeenCalledTimes(1);
      expect(mockStartSpan).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'dictionary_search' }),
        expect.any(Function),
      );
    });

    it('re-throws errors from the wrapped function', async () => {
      const fn = vi.fn().mockRejectedValue(new Error('test error'));
      await expect(traceAsync('test', fn)).rejects.toThrow('test error');
    });
  });
});
