import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocale } from '@/contexts/LocaleContext';
import type { AppLocale } from '@/lib/i18n';
import { colors, fonts, radii, spacing } from '@/lib/theme';

const OPTIONS: AppLocale[] = ['ro', 'en'];

export function LanguageSelector() {
  const { locale, setLocale, t } = useLocale();

  return (
    <View
      style={styles.wrap}
      accessibilityRole="radiogroup"
      accessibilityLabel={t('language.label')}
    >
      {OPTIONS.map((code) => {
        const active = locale === code;
        return (
          <Pressable
            key={code}
            accessibilityRole="radio"
            accessibilityState={{ selected: active, checked: active }}
            // Visible label must match accessible name (Lighthouse label-content-name-mismatch).
            accessibilityLabel={code.toUpperCase()}
            // RN Web omits aria-checked for role=radio unless set explicitly.
            {...(Platform.OS === 'web' ? ({ 'aria-checked': active } as object) : null)}
            onPress={() => setLocale(code)}
            style={[styles.chip, active && styles.active]}
          >
            <Text style={[styles.text, active && styles.textActive]}>{code.toUpperCase()}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    backgroundColor: colors.bgMuted,
    borderRadius: radii.pill,
    padding: 2,
    borderWidth: 1,
    borderColor: colors.line,
  },
  chip: {
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  active: {
    backgroundColor: colors.bgElevated,
  },
  text: {
    fontFamily: fonts.sansMedium,
    fontSize: 12,
    color: colors.inkMuted,
  },
  textActive: {
    color: colors.ink,
    fontFamily: fonts.sansBold,
  },
});
