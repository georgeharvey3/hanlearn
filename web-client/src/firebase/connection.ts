import { disableNetwork, enableNetwork } from 'firebase/firestore';
import { db } from './config';

/**
 * A fresh connection to Firestore, for a request that has stalled.
 *
 * On an iPhone, a load that starts soon after the app comes back to the
 * foreground can wait about 30 seconds on a connection that is no longer
 * there, and then finish on its own (Sentry, December 2026). Going out of the
 * screen and back in loads at once. Turning the network of the SDK off and on
 * again closes its streams and opens new ones, which is what that does by hand.
 *
 * While the network is off, a `getDocs` or `getDoc` that is still waiting
 * answers from the local cache, which holds next to nothing in this app. So
 * the listeners hear of a reset before it starts: a tracked load drops the
 * attempt that is running and starts again once the reset is done. A read that
 * must not answer from the cache, such as the reads of the save of a session,
 * uses `getDocFromServer`, which fails instead.
 *
 * A write waiting in the SDK is not lost: it stays in its queue and is sent
 * again on the new connection.
 */

// The running reset, as a promise that never rejects: a waiting request goes
// on whether the reset worked or not.
let resetting: Promise<void> | null = null;
const listeners = new Set<() => void>();

/** Hear of each reset, before the network goes off. Returns the unsubscribe. */
export function onConnectionReset(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Resolves when no reset is running, or null at once when none is. A request
 * that starts during a reset waits for it, so that it does not answer from the
 * cache.
 */
export function connectionReady(): Promise<void> | null {
  return resetting;
}

/**
 * Turn the network of Firestore off and on again. A second call during a reset
 * joins it, and cannot fail. The first call rejects if the reset failed.
 */
export function resetFirestoreConnection(): Promise<void> {
  if (resetting) return resetting;
  const reset = (async () => {
    try {
      await disableNetwork(db);
    } finally {
      await enableNetwork(db);
    }
  })();
  const settled = reset.then(
    () => undefined,
    () => undefined,
  );
  resetting = settled;
  void settled.then(() => {
    if (resetting === settled) resetting = null;
  });
  listeners.forEach((listener) => listener());
  return reset;
}
