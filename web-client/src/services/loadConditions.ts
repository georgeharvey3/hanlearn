import { auth } from '../firebase/config';
import { secondsSinceVisible } from '../utils/pageVisibility';

/**
 * The conditions around a load that timed out (#664). Each value tests one
 * suspect cause of a hang: a stalled network, a stale connection after the
 * app comes back to the foreground, the home-screen app, and an auth token
 * refresh that does not finish. No user text and no word data.
 */
export interface LoadConditions {
  online: boolean;
  /** `navigator.connection`, where the browser gives it (not Safari). */
  connectionType: string | null;
  effectiveType: string | null;
  secondsSinceVisible: number | null;
  /** Whether the app runs as a home-screen app. */
  standalone: boolean;
  authTokenAgeSeconds: number | null;
}

interface NetworkInformation {
  type?: string;
  effectiveType?: string;
}

/** A Firebase ID token lives for one hour. */
const TOKEN_LIFETIME_SECONDS = 3600;

/**
 * The age of the current ID token. The SDK gives the issue time only through
 * `getIdTokenResult`, which refreshes an expired token over the network, and
 * a report must not wait on a request that may hang too. The expiry time that
 * the SDK keeps in memory gives the age at once. It is not a public field, so
 * a change to the SDK gives null here, not an error.
 */
function authTokenAgeSeconds(): number | null {
  const user = auth.currentUser as unknown as {
    stsTokenManager?: { expirationTime?: number };
  } | null;
  const expiration = user?.stsTokenManager?.expirationTime;
  if (typeof expiration !== 'number') return null;
  return Math.round(TOKEN_LIFETIME_SECONDS - (expiration - Date.now()) / 1000);
}

function isStandalone(): boolean {
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const displayMode =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  return iosStandalone || displayMode;
}

export function loadConditions(): LoadConditions {
  const connection = (navigator as Navigator & { connection?: NetworkInformation }).connection;
  return {
    online: navigator.onLine,
    connectionType: connection?.type ?? null,
    effectiveType: connection?.effectiveType ?? null,
    secondsSinceVisible: secondsSinceVisible(),
    standalone: isStandalone(),
    authTokenAgeSeconds: authTokenAgeSeconds(),
  };
}
