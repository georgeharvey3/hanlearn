import * as Sentry from '@sentry/react';

import { isTransientError } from '../utils/retry';

/**
 * Error reporting for the web client.
 *
 * See docs/adr/0001-error-reporting-for-the-cloud-functions.md. Every event
 * from the client carries `layer: client`, set once in sentry.ts, so that it
 * can be told apart from the `layer: functions` event that the Cloud Function
 * raises for the same failure.
 *
 * Every client report goes through this function, so that each event has a
 * `feature` tag and a dropped request is a warning. A test fails when another
 * file calls `captureException` (reportPath.test.ts, #646).
 */

interface ReportOptions {
  /** The part of the application that failed, e.g. 'tts' or 'sentence-score'. */
  feature: string;
  /** Extra values that help explain the failure. Never put user text here. */
  context?: Record<string, unknown>;
  /**
   * Defaults to 'error', or 'warning' for a request the network dropped: that
   * is the connection, not a bug to fix. Use 'warning' where the fallback is
   * good enough.
   */
  level?: Sentry.SeverityLevel;
}

/** Returns the id of the Sentry event, so that a later event can name it. */
export function reportError(error: unknown, options: ReportOptions): string {
  const { feature, context, level } = options;

  return Sentry.withScope((scope) => {
    scope.setTag('feature', feature);
    const resolvedLevel = level ?? (isTransientError(error) ? 'warning' : undefined);
    if (resolvedLevel) scope.setLevel(resolvedLevel);
    if (context) scope.setContext('detail', context);
    return Sentry.captureException(error);
  });
}
