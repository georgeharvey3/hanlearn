import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';

import { useSlowLoad } from './useSlowLoad';
import { LOAD_SLOW_MS } from '../utils/loadLimits';

describe('useSlowLoad', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('turns slow when a load is still open at 8 seconds', () => {
    const { result } = renderHook(() => useSlowLoad(true));
    act(() => vi.advanceTimersByTime(LOAD_SLOW_MS - 1));
    expect(result.current).toBe(false);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toBe(true);
  });

  it('is never slow when the load ends first', () => {
    const { result, rerender } = renderHook(({ loading }) => useSlowLoad(loading), {
      initialProps: { loading: true },
    });
    act(() => vi.advanceTimersByTime(LOAD_SLOW_MS - 1));
    rerender({ loading: false });
    act(() => vi.advanceTimersByTime(LOAD_SLOW_MS));
    expect(result.current).toBe(false);
  });

  it('starts the clock again when a Retry starts a new load', () => {
    const { result, rerender } = renderHook(({ loading }) => useSlowLoad(loading), {
      initialProps: { loading: true },
    });
    act(() => vi.advanceTimersByTime(LOAD_SLOW_MS));
    rerender({ loading: false });
    rerender({ loading: true });
    expect(result.current).toBe(false);
    act(() => vi.advanceTimersByTime(LOAD_SLOW_MS));
    expect(result.current).toBe(true);
  });
});
