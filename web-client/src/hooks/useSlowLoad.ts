import { useEffect, useState } from 'react';

import { LOAD_SLOW_MS } from '../utils/loadLimits';

/**
 * Whether a load has run for `LOAD_SLOW_MS`, for the "Still loading…" hint
 * (#664). The clock starts when `loading` turns true, so a Retry starts it
 * again.
 */
export function useSlowLoad(loading = true): boolean {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    setSlow(false);
    if (!loading) return undefined;
    const timer = setTimeout(() => setSlow(true), LOAD_SLOW_MS);
    return () => clearTimeout(timer);
  }, [loading]);
  return loading && slow;
}
