import { Platform } from 'react-native';

export const colors = {
  bg: '#EDE9E2',
  bgMuted: '#E3DED5',
  bgElevated: '#FAF8F4',
  ink: '#152018',
  inkMuted: '#5A645C',
  /** WCAG AA (≥4.5:1) on bg / bgElevated (was #8B948C / #6B736C). */
  inkFaint: '#4F574F',
  line: '#D2CBC0',
  brand: '#1F4D32',
  brandDark: '#143524',
  brandSoft: '#DCEADF',
  accent: '#9A4A22',
  accentSoft: '#F3E4DA',
  danger: '#9B2F24',
  dangerSoft: '#F6E6E3',
  success: '#1F4D32',
  successSoft: '#DCEADF',
  mapDust: '#C4B9A8',
  white: '#FFFFFF',
  overlay: 'rgba(21, 32, 24, 0.5)',
  heroFrom: '#1F4D32',
  heroVia: '#163A27',
  heroTo: '#2A4030',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
};

const webSans = 'DM Sans, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif';
const webSerif = '"Source Serif 4", Georgia, "Times New Roman", serif';

export const fonts = {
  sans: Platform.select({ web: webSans, default: 'DMSans_400Regular' })!,
  sansMedium: Platform.select({ web: webSans, default: 'DMSans_500Medium' })!,
  sansBold: Platform.select({ web: webSans, default: 'DMSans_700Bold' })!,
  display: Platform.select({ web: webSerif, default: 'SourceSerif4_600SemiBold' })!,
  displayBold: Platform.select({ web: webSerif, default: 'SourceSerif4_700Bold' })!,
};

export const typography = {
  displayHero: { fontFamily: fonts.displayBold, fontSize: 40, lineHeight: 46 },
  displayLg: { fontFamily: fonts.display, fontSize: 28, lineHeight: 34 },
  displayMd: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28 },
  title: { fontFamily: fonts.sansBold, fontSize: 17, lineHeight: 24 },
  body: { fontFamily: fonts.sans, fontSize: 15, lineHeight: 22 },
  caption: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 18 },
  label: { fontFamily: fonts.sansMedium, fontSize: 13, lineHeight: 18 },
};

export const layout = {
  mobileMax: 639,
  tabletMin: 640,
  desktopMin: 1024,
  contentMax: 1320,
  contentNarrow: 480,
  gutterMobile: spacing.lg,
  gutterDesktop: spacing.xxl,
};

export const shadows = {
  soft: {
    shadowColor: '#152018',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 16,
    elevation: 3,
  },
  lift: {
    shadowColor: '#152018',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.1,
    shadowRadius: 28,
    elevation: 6,
  },
};
