import { useEffect, useRef } from 'react';
import { router, type Href } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import {
  addNotificationResponseListener,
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
    if (isDemo) return;
    void configureNotificationHandler();
  }, [isDemo]);

  useEffect(() => {
    if (isDemo || !user?.id) return;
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
    if (isDemo) return;
    const sub = addNotificationResponseListener((listingId) => {
      router.push(`/listing/${listingId}` as Href);
    });
    return () => sub.remove();
  }, [isDemo]);

  return null;
}
