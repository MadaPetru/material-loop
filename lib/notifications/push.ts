import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { marketplace } from '@/lib/api/marketplace';

export async function configureNotificationHandler() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

function projectId() {
  return (
    Constants.easConfig?.projectId ??
    (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId
  );
}

/**
 * Request permission (if needed) and upsert the Expo push token for the signed-in user.
 * No-ops in demo mode / missing project id.
 */
export async function registerPushTokenForUser(userId: string): Promise<string | null> {
  if (marketplace.isDemo) return null;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('listing-alerts', {
      name: 'Anunțuri noi',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const existing = await Notifications.getPermissionsAsync();
  let status = existing.status;
  if (status !== 'granted') {
    const asked = await Notifications.requestPermissionsAsync();
    status = asked.status;
  }
  if (status !== 'granted') return null;

  const id = projectId();
  if (!id) return null;

  const tokenResult = await Notifications.getExpoPushTokenAsync({ projectId: id });
  const token = tokenResult.data;
  if (!token) return null;

  await marketplace.upsertPushToken(userId, token, Platform.OS);
  return token;
}

export async function unregisterPushTokenForUser(userId: string) {
  if (marketplace.isDemo) return;
  try {
    const id = projectId();
    if (!id) {
      await marketplace.deletePushToken(userId);
      return;
    }
    const tokenResult = await Notifications.getExpoPushTokenAsync({ projectId: id });
    await marketplace.deletePushToken(userId, tokenResult.data);
  } catch {
    await marketplace.deletePushToken(userId).catch(() => undefined);
  }
}

export function addNotificationResponseListener(
  handler: (listingId: string) => void,
): { remove: () => void } {
  return Notifications.addNotificationResponseReceivedListener((response) => {
    const data = response.notification.request.content.data as { listingId?: string };
    if (data?.listingId) handler(data.listingId);
  });
}
