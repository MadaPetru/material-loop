import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { marketplace } from '@/lib/api/marketplace';

let Notifications: typeof import('expo-notifications') | null = null;

async function getNotifications() {
  if (Platform.OS === 'web') return null;
  if (!Notifications) {
    Notifications = await import('expo-notifications');
  }
  return Notifications;
}

export async function configureNotificationHandler() {
  const mod = await getNotifications();
  if (!mod) return;
  mod.setNotificationHandler({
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
 * No-ops on web / Expo Go Android / missing project id.
 */
export async function registerPushTokenForUser(userId: string): Promise<string | null> {
  if (Platform.OS === 'web' || marketplace.isDemo) return null;
  const mod = await getNotifications();
  if (!mod) return null;

  if (Platform.OS === 'android') {
    await mod.setNotificationChannelAsync('listing-alerts', {
      name: 'Anunțuri noi',
      importance: mod.AndroidImportance.DEFAULT,
    });
  }

  const existing = await mod.getPermissionsAsync();
  let status = existing.status;
  if (status !== 'granted') {
    const asked = await mod.requestPermissionsAsync();
    status = asked.status;
  }
  if (status !== 'granted') return null;

  const id = projectId();
  if (!id) return null;

  const tokenResult = await mod.getExpoPushTokenAsync({ projectId: id });
  const token = tokenResult.data;
  if (!token) return null;

  await marketplace.upsertPushToken(userId, token, Platform.OS);
  return token;
}

export async function unregisterPushTokenForUser(userId: string) {
  if (Platform.OS === 'web' || marketplace.isDemo) return;
  try {
    const mod = await getNotifications();
    if (!mod) {
      await marketplace.deletePushToken(userId);
      return;
    }
    const id = projectId();
    if (!id) {
      await marketplace.deletePushToken(userId);
      return;
    }
    const tokenResult = await mod.getExpoPushTokenAsync({ projectId: id });
    await marketplace.deletePushToken(userId, tokenResult.data);
  } catch {
    await marketplace.deletePushToken(userId).catch(() => undefined);
  }
}
