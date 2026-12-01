import * as Sentry from '@sentry/react';
import { BUILD_ID } from './utils/appVersion';

const dsn = import.meta.env.VITE_SENTRY_DSN;

if (!import.meta.env.DEV && dsn) {
  Sentry.init({
    dsn,
    // The commit the build stamps into the bundle. The Cloud Functions send the
    // same value, so Sentry can compare one release with another.
    release: BUILD_ID,
    environment: import.meta.env.VITE_SENTRY_ENV || 'production',
    integrations: [
      Sentry.browserTracingIntegration(),
      Sentry.replayIntegration({
        maskAllText: true,
      }),
    ],
    // Every trace: with one main learner, a sample is too small to compare releases.
    tracesSampleRate: 1.0,
    replaysSessionSampleRate: 0.0,
    replaysOnErrorSampleRate: 1.0,
  });

  // Tells a client event apart from the layer:functions event that a Cloud
  // Function raises for the same failure.
  Sentry.setTag('layer', 'client');
}

export function isInitialised(): boolean {
  return !import.meta.env.DEV && !!dsn;
}
