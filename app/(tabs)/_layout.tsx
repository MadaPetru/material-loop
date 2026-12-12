import { useEffect } from 'react';
import { Tabs, router } from 'expo-router';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { DesktopNav } from '@/components/layout/DesktopNav';
import { LanguageSelector } from '@/components/ui/LanguageSelector';
import { useAuth } from '@/contexts/AuthContext';
import { useLocale } from '@/contexts/LocaleContext';
import { useUnreadMessages } from '@/contexts/UnreadMessagesContext';
import { colors, fonts } from '@/lib/theme';
import { useResponsive } from '@/lib/useResponsive';

/** Lightweight glyphs — avoids loading FontAwesome.ttf on first paint (LCP/font-display). */
const TAB_GLYPHS = {
  home: '⌂',
  search: '⌕',
  'plus-circle': '+',
  heart: '♥',
  comments: '☰',
  envelope: '✉',
  shield: '⚙',
  bullhorn: '◎',
  user: '☺',
} as const;

function TabIcon(props: { name: keyof typeof TAB_GLYPHS; color: string }) {
  return (
    <Text
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ color: props.color, fontSize: 18, marginBottom: -2, lineHeight: 22 }}
    >
      {TAB_GLYPHS[props.name]}
    </Text>
  );
}

/** RN Web: `dataSet` → HTML data-* for CSS breakpoints (no hydration CLS). */
function webData(ml: string): object {
  return Platform.OS === 'web' ? { dataSet: { ml } } : {};
}

export default function TabLayout() {
  const { isDesktop, isTablet } = useResponsive();
  const { t, locale } = useLocale();
  const { can, refresh, user } = useAuth();
  const { unreadCount } = useUnreadMessages();
  const showAdmin =
    can('admin.panel') ||
    can('marketing.panel') ||
    can('admin.users.read') ||
    can('admin.roles.read') ||
    can('marketing.ads.read');
  // Web: never toggle tab bar via JS (CSS media query hides it) — avoids desktop CLS.
  const hideTabBar = Platform.OS !== 'web' && isDesktop;
  const messagesBadge =
    unreadCount > 0 ? (unreadCount > 99 ? '99+' : unreadCount) : undefined;
  const showDesktopNav = Platform.OS === 'web' || isDesktop;
  const showMobileLang = Platform.OS === 'web' || !isDesktop;

  // Reload profile (roles → entitlements) so Admin tab appears after DB/admin changes.
  useEffect(() => {
    if (!user) return;
    refresh().catch(() => {
      /* keep current session */
    });
  }, [user?.id, refresh]);

  return (
    <View style={styles.root}>
      {showDesktopNav ? (
        <View {...webData('desktop-nav')} style={styles.desktopNavSlot}>
          <DesktopNav />
        </View>
      ) : null}
      {showMobileLang ? (
        <View {...webData('mobile-lang')} style={styles.mobileLang}>
          <LanguageSelector />
        </View>
      ) : null}
      <Tabs
        // Remount when admin/marketing entitlement appears, otherwise href:null stays stuck.
        key={`${locale}-${showAdmin ? 'with-admin' : 'no-admin'}`}
        screenOptions={{
          tabBarActiveTintColor: colors.brand,
          tabBarInactiveTintColor: colors.inkFaint,
          tabBarStyle: hideTabBar
            ? { display: 'none', height: 0 }
            : {
                backgroundColor: colors.bgElevated,
                borderTopColor: colors.line,
                height: isTablet ? 64 : undefined,
                paddingBottom: Platform.OS === 'ios' ? undefined : 6,
              },
          tabBarLabelStyle: {
            fontFamily: fonts.sansMedium,
            fontSize: isTablet ? 12 : 11,
          },
          headerStyle: { backgroundColor: colors.bg },
          headerTitleStyle: { fontFamily: fonts.sansBold, color: colors.ink },
          headerShadowVisible: false,
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: t('nav.home'),
            href: '/',
            tabBarIcon: ({ color }) => <TabIcon name="home" color={String(color)} />,
            headerShown: false,
          }}
          listeners={{
            tabPress: (e) => {
              e.preventDefault();
              router.navigate('/');
            },
          }}
        />
        <Tabs.Screen
          name="search"
          options={{
            title: t('nav.search'),
            href: '/search',
            headerShown: !isDesktop,
            tabBarIcon: ({ color }) => <TabIcon name="search" color={String(color)} />,
          }}
          listeners={{
            tabPress: (e) => {
              e.preventDefault();
              router.navigate('/search');
            },
          }}
        />
        <Tabs.Screen
          name="sell"
          options={{
            title: t('nav.sell'),
            href: '/sell',
            tabBarIcon: ({ color }) => <TabIcon name="plus-circle" color={String(color)} />,
          }}
        />
        <Tabs.Screen
          name="favorites"
          options={{
            title: t('nav.favorites'),
            href: '/favorites',
            tabBarIcon: ({ color }) => <TabIcon name="heart" color={String(color)} />,
          }}
        />
        <Tabs.Screen
          name="messages"
          options={{
            title: t('nav.messages'),
            href: '/messages',
            headerShown: !isDesktop,
            tabBarBadge: messagesBadge,
            tabBarBadgeStyle: {
              backgroundColor: colors.accent,
              color: colors.white,
              fontSize: 11,
              fontFamily: fonts.sansBold,
              minWidth: 18,
              height: 18,
              lineHeight: 16,
            },
            tabBarIcon: ({ color }) => <TabIcon name="comments" color={String(color)} />,
          }}
        />
        <Tabs.Screen
          name="contact"
          options={{
            title: t('nav.contact'),
            href: '/contact',
            headerShown: !isDesktop,
            tabBarIcon: ({ color }) => <TabIcon name="envelope" color={String(color)} />,
          }}
          listeners={{
            tabPress: (e) => {
              e.preventDefault();
              router.navigate('/contact');
            },
          }}
        />
        <Tabs.Screen
          name="admin"
          options={{
            title: can('admin.panel') ? t('nav.admin') : t('nav.marketing'),
            href: showAdmin ? '/admin' : null,
            headerShown: !isDesktop,
            tabBarIcon: ({ color }) => (
              <TabIcon
                name={can('admin.panel') ? 'shield' : 'bullhorn'}
                color={String(color)}
              />
            ),
          }}
          listeners={{
            tabPress: (e) => {
              e.preventDefault();
              if (showAdmin) router.navigate('/admin');
            },
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: t('nav.profile'),
            href: '/profile',
            tabBarIcon: ({ color }) => <TabIcon name="user" color={String(color)} />,
          }}
          listeners={{
            tabPress: (e) => {
              e.preventDefault();
              router.navigate('/profile');
            },
          }}
        />
      </Tabs>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  desktopNavSlot: {
    width: '100%',
  },
  mobileLang: {
    position: 'absolute',
    top: Platform.OS === 'web' ? 12 : 48,
    right: 16,
    zIndex: 20,
  },
});
