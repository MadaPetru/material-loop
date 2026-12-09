import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { router, type Href } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import {
  configureNotificationHandler,
  registerPushTokenForUser,
} from '@/lib/notifications/push';

/**
 * Registers Expo push tokens when the user has push alerts enabled,
 * and routes notification taps to the listing detail screen.
 */
export function PushBootstrap() {
  const { user, isDemo } = useAuth();
  const lastTokenUser = useRef<string | null>(null);

  useEffect(() => {
    if (Platform.OS === 'web' || isDemo) return;
    void configureNotificationHandler();
  }, [isDemo]);

  useEffect(() => {
    if (Platform.OS === 'web' || isDemo || !user?.id) return;
    if (!user.notifyPushNewListings) {
      lastTokenUser.current = null;
      return;
    }
    const key = `${user.id}:on`;
    if (lastTokenUser.current === key) return;
    lastTokenUser.current = key;
    void registerPushTokenForUser(user.id).catch(() => {
      lastTokenUser.current = null;
    });
  }, [user?.id, user?.notifyPushNewListings, isDemo]);

  useEffect(() => {
    if (Platform.OS === 'web' || isDemo) return;
    let sub: { remove: () => void } | undefined;
    let cancelled = false;

    void (async () => {
      const Notifications = await import('expo-notifications');
      if (cancelled) return;
      sub = Notifications.addNotificationResponseReceivedListener((response) => {
        const data = response.notification.request.content.data as {
          listingId?: string;
        };
        if (data?.listingId) {
          router.push(`/listing/${data.listingId}` as Href);
        }
      });
    })();

    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, [isDemo]);

  return null;
}
