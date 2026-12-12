import { Link, usePathname, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LanguageSelector } from '@/components/ui/LanguageSelector';
import { useAuth } from '@/contexts/AuthContext';
import { useLocale } from '@/contexts/LocaleContext';
import { useUnreadMessages } from '@/contexts/UnreadMessagesContext';
import { colors, fonts, radii, spacing } from '@/lib/theme';

type NavLink = {
  href: Href;
  label: string;
  match: (p: string) => boolean;
  badge?: number;
};

export function DesktopNav() {
  const pathname = usePathname();
  const { user, can } = useAuth();
  const { t } = useLocale();
  const { unreadCount } = useUnreadMessages();

  const links: NavLink[] = [
    { href: '/', label: t('nav.home'), match: (p) => p === '/' || p === '/index' },
    { href: '/search', label: t('nav.search'), match: (p) => p.startsWith('/search') },
    {
      href: '/sell',
      label: t('nav.sell'),
      match: (p) =>
        p.startsWith('/sell') || p.startsWith('/listing/create') || p.startsWith('/my-listings'),
    },
    { href: '/favorites', label: t('nav.favorites'), match: (p) => p.startsWith('/favorites') },
    {
      href: '/messages',
      label: t('nav.messages'),
      match: (p) => p.startsWith('/messages'),
      badge: unreadCount,
    },
    { href: '/contact', label: t('nav.contact'), match: (p) => p.startsWith('/contact') },
    ...(can('admin.panel') ||
    can('marketing.panel') ||
    can('admin.users.read') ||
    can('admin.roles.read') ||
    can('marketing.ads.read')
      ? [
          {
            href: '/admin' as Href,
            label: can('admin.panel') ? t('nav.admin') : t('nav.marketing'),
            match: (p: string) => p.startsWith('/admin'),
          },
        ]
      : []),
    {
      href: '/profile',
      label: t('nav.profile'),
      match: (p) => p.startsWith('/profile') || p.startsWith('/u/'),
    },
  ];

  return (
    <View style={styles.bar}>
      <Link href="/" asChild>
        <Pressable accessibilityRole="link" accessibilityLabel={t('common.brand')}>
          <Text style={styles.brand}>{t('common.brand')}</Text>
        </Pressable>
      </Link>
      <View style={styles.links}>
        {links.map((link) => {
          const active = link.match(pathname);
          const badge = link.badge ?? 0;
          return (
            <Link
              key={String(link.href)}
              href={link.href}
              style={[styles.link, active && styles.linkActive]}
              accessibilityRole="link"
              accessibilityState={{ selected: active }}
            >
              <Text style={[styles.linkText, active && styles.linkTextActive]}>{link.label}</Text>
              {badge > 0 ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
                </View>
              ) : null}
            </Link>
          );
        })}
      </View>
      <View style={styles.right}>
        <LanguageSelector />
        {user ? (
          <Link href="/profile" asChild>
            <Pressable accessibilityRole="link" accessibilityLabel={t('nav.profile')} hitSlop={8}>
              <Text style={styles.user} numberOfLines={1}>
                {user.displayName}
              </Text>
            </Pressable>
          </Link>
        ) : (
          <Link href="/(auth)/login" asChild>
            <Pressable
              style={styles.loginBtn}
              accessibilityRole="link"
              accessibilityLabel={t('nav.login')}
            >
              <Text style={styles.loginText}>{t('nav.login')}</Text>
            </Pressable>
          </Link>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.md,
    backgroundColor: colors.bgElevated,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  brand: {
    fontFamily: fonts.displayBold,
    fontSize: 22,
    color: colors.brand,
    minWidth: 160,
  },
  links: { flex: 1, flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
  },
  linkActive: { backgroundColor: colors.brandSoft },
  linkText: { fontFamily: fonts.sansMedium, color: colors.inkMuted, fontSize: 14 },
  linkTextActive: { color: colors.brandDark, fontFamily: fonts.sansBold },
  badge: {
    minWidth: 18,
    height: 18,
    paddingHorizontal: 5,
    borderRadius: radii.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontFamily: fonts.sansBold,
    color: colors.white,
    fontSize: 11,
    lineHeight: 14,
  },
  right: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  user: {
    fontFamily: fonts.sansMedium,
    color: colors.brand,
    fontSize: 14,
    maxWidth: 160,
    textDecorationLine: 'underline',
  },
  loginBtn: {
    backgroundColor: colors.brand,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
  },
  loginText: { fontFamily: fonts.sansBold, color: colors.white, fontSize: 14 },
});
