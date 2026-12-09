import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { router, type Href } from 'expo-router';
import { marketplace } from '@/lib/api/marketplace';
import {
  hasAllEntitlements,
  hasAnyEntitlement,
  hasEntitlement,
  resolveEntitlements,
  type Entitlement,
} from '@/lib/entitlements';
import { unregisterPushTokenForUser } from '@/lib/notifications/push';
import { getSupabase } from '@/lib/supabase';
import { IS_DEMO } from '@/lib/config';
import type { Profile } from '@/lib/types';

type AuthContextValue = {
  user: Profile | null;
  loading: boolean;
  isDemo: boolean;
  /** Effective entitlements for the signed-in user (union of role entitlements). */
  entitlements: Entitlement[];
  /**
   * RBAC gate — check entitlements, never roles:
   * `can('listings.edit_own')`, `can('messages.send')`, `can('admin.users.roles')`, …
   */
  can: (entitlement: Entitlement) => boolean;
  canAny: (entitlements: readonly Entitlement[]) => boolean;
  canAll: (entitlements: readonly Entitlement[]) => boolean;
  refresh: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<void>;
  /** Returns null on web while the browser redirects to Google. */
  signInWithGoogle: () => Promise<Profile | null>;
  signOut: () => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  updateProfile: (patch: Partial<Profile>) => Promise<void>;
  requestPhoneVerification: (phone: string) => Promise<{ phone: string; demoCode?: string }>;
  confirmPhoneVerification: (phone: string, token: string) => Promise<void>;
  clearPhone: () => Promise<void>;
  deleteAccount: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      await marketplace.loadRoleCatalog();
    } catch {
      /* keep default / last catalog */
    }
    const session = await marketplace.getSession();
    setUser(session);
  }, []);

  useEffect(() => {
    let mounted = true;
    refresh()
      .catch(() => {
        if (mounted) setUser(null);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    // Re-fetch profile when app returns to foreground (picks up roles changed in DB/admin).
    const onAppState = (state: AppStateStatus) => {
      if (state === 'active') {
        refresh().catch(() => {
          /* keep current user */
        });
      }
    };
    const appSub = AppState.addEventListener('change', onAppState);

    if (IS_DEMO) {
      return () => {
        mounted = false;
        appSub.remove();
      };
    }

    const sb = getSupabase();
    if (!sb) {
      return () => {
        mounted = false;
        appSub.remove();
      };
    }

    const { data: sub } = sb.auth.onAuthStateChange(async (event) => {
      if (!mounted) return;
      if (event === 'SIGNED_OUT') {
        setUser(null);
        return;
      }
      if (event === 'PASSWORD_RECOVERY') {
        try {
          router.replace('/(auth)/reset-password' as Href);
        } catch {
          /* navigation may be unavailable during early boot */
        }
      }
      try {
        try {
          await marketplace.loadRoleCatalog();
        } catch {
          /* keep catalog */
        }
        const session = await marketplace.getSession();
        if (mounted) setUser(session);
      } catch {
        if (mounted) setUser(null);
      }
    });

    return () => {
      mounted = false;
      appSub.remove();
      sub.subscription.unsubscribe();
    };
  }, [refresh]);

  const entitlements = useMemo(
    () => (user ? resolveEntitlements(user.roles) : []),
    [user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isDemo: marketplace.isDemo,
      entitlements,
      can: (entitlement) => hasEntitlement(user, entitlement),
      canAny: (list) => hasAnyEntitlement(user, list),
      canAll: (list) => hasAllEntitlements(user, list),
      refresh,
      signIn: async (email, password) => {
        const profile = await marketplace.signIn(email, password);
        setUser(profile);
      },
      signUp: async (email, password, displayName) => {
        const profile = await marketplace.signUp(email, password, displayName);
        setUser(profile);
      },
      signInWithGoogle: async () => {
        const profile = await marketplace.signInWithGoogle();
        if (profile) setUser(profile);
        return profile;
      },
      signOut: async () => {
        if (user?.id) {
          await unregisterPushTokenForUser(user.id).catch(() => undefined);
        }
        await marketplace.signOut();
        setUser(null);
      },
      updatePassword: async (password) => {
        await marketplace.updatePassword(password);
      },
      updateProfile: async (patch) => {
        if (!user) return;
        const next = await marketplace.updateProfile(user.id, patch);
        setUser(next);
      },
      requestPhoneVerification: async (phone) => {
        if (!user) throw new Error('Autentifică-te din nou.');
        return marketplace.requestPhoneVerification(user.id, phone);
      },
      confirmPhoneVerification: async (phone, token) => {
        if (!user) throw new Error('Autentifică-te din nou.');
        const next = await marketplace.confirmPhoneVerification(user.id, phone, token);
        setUser(next);
      },
      clearPhone: async () => {
        if (!user) return;
        const next = await marketplace.clearPhone(user.id);
        setUser(next);
      },
      deleteAccount: async () => {
        if (!user) throw new Error('Autentifică-te din nou.');
        await marketplace.deleteAccount(user.id);
        setUser(null);
      },
    }),
    [user, loading, refresh, entitlements],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
