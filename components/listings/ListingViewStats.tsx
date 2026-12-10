import { StyleSheet, Text, View } from 'react-native';
import { useLocale } from '@/contexts/LocaleContext';
import { colors, fonts, radii, spacing } from '@/lib/theme';
import type { ListingViewStats as Stats } from '@/lib/types';

export function ListingViewStatsPanel({
  stats,
  title,
}: {
  stats: Stats;
  title?: string;
}) {
  const { t } = useLocale();
  const heading = title ?? t('listingViews.title');

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{heading}</Text>
      <Text style={styles.hint}>{t('listingViews.hint')}</Text>
      <View style={styles.row}>
        <StatCell label={t('listingViews.today')} value={stats.today} />
        <StatCell label={t('listingViews.days7')} value={stats.days7} />
        <StatCell label={t('listingViews.days30')} value={stats.days30} />
      </View>
    </View>
  );
}

function StatCell({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.cell}>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm,
  },
  title: {
    fontFamily: fonts.sansBold,
    fontSize: 14,
    color: colors.ink,
  },
  hint: {
    fontFamily: fonts.sans,
    fontSize: 12,
    color: colors.inkMuted,
    lineHeight: 16,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  cell: {
    flex: 1,
    minWidth: 0,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bg,
    alignItems: 'center',
    gap: 2,
  },
  value: {
    fontFamily: fonts.sansBold,
    fontSize: 20,
    color: colors.ink,
  },
  label: {
    fontFamily: fonts.sans,
    fontSize: 11,
    color: colors.inkMuted,
    textAlign: 'center',
  },
});
