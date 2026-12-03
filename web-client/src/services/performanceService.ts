import * as Sentry from '@sentry/react';
import { logEvent } from 'firebase/analytics';
import { onLCP, onINP, onCLS, type Metric } from 'web-vitals';
import { analytics } from '../firebase/config';

/**
 * Report a Web Vitals metric to Firebase Analytics.
 */
function reportWebVital(metric: Metric): void {
  if (import.meta.env.DEV) {
    console.debug(`[Web Vitals] ${metric.name}:`, metric.value, metric.rating);
    return;
  }

  if (analytics) {
    logEvent(analytics, 'web_vitals', {
      metric_name: metric.name,
      metric_value: Math.round(metric.name === 'CLS' ? metric.value * 1000 : metric.value),
      metric_rating: metric.rating,
      metric_id: metric.id,
    });
  }
}

/**
 * Initialise Web Vitals observers. Call once at app startup.
 */
export function initPerformanceMonitoring(): void {
  onLCP(reportWebVital);
  onINP(reportWebVital);
  onCLS(reportWebVital);
}

/**
 * Run an async function in a Sentry span, so the span is a child of the page
 * trace. When Sentry is not initialised (development), the function runs
 * without a recorded span. The callers and their test mocks depend on this
 * one seam, not on the Sentry SDK.
 */
export function traceAsync<T>(name: string, fn: () => Promise<T>): Promise<T> {
  return Sentry.startSpan({ name, op: 'function' }, fn);
}
