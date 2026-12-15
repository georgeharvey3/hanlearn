/**
 * When the page last came back to the foreground, for the timeout report of a
 * load (#664). An iOS home-screen app that comes back from the background may
 * hold a stale connection, so the report says how long ago that happened.
 *
 * The version check listens to the same event for its own reason
 * (hooks/useVersionCheck.ts). The two stay separate: each does one thing.
 */
let lastVisibleAt: number | null = null;
let started = false;

function onVisibilityChange(): void {
  if (document.visibilityState === 'visible') lastVisibleAt = Date.now();
}

/** Start the clock once, at app start. A second call does nothing. */
export function startVisibilityClock(): void {
  if (started || typeof document === 'undefined') return;
  started = true;
  if (document.visibilityState === 'visible') lastVisibleAt = Date.now();
  document.addEventListener('visibilitychange', onVisibilityChange);
}

/** The seconds since the page last became visible, or null if the clock never saw it. */
export function secondsSinceVisible(): number | null {
  return lastVisibleAt === null ? null : Math.round((Date.now() - lastVisibleAt) / 1000);
}
