/** Web stub — remote push is native-only. */

export async function configureNotificationHandler() {
  /* no-op on web */
}

export async function registerPushTokenForUser(_userId: string): Promise<string | null> {
  return null;
}

export async function unregisterPushTokenForUser(_userId: string) {
  /* no-op on web */
}

export function addNotificationResponseListener(
  _handler: (listingId: string) => void,
): { remove: () => void } {
  return { remove: () => undefined };
}
