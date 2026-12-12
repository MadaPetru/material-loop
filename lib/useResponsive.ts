import { useSyncExternalStore } from 'react';
import { Platform, useWindowDimensions } from 'react-native';
import { layout } from '@/lib/theme';

export type Breakpoint = 'mobile' | 'tablet' | 'desktop';

/** SSR + hydration snapshot — must match static export (mobile-first). */
const SSR_WIDTH = layout.mobileMax;
const SSR_HEIGHT = 844;

function subscribeWidth(onChange: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('resize', onChange);
  return () => window.removeEventListener('resize', onChange);
}

function subscribeHeight(onChange: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('resize', onChange);
  return () => window.removeEventListener('resize', onChange);
}

/**
 * Breakpoints for layout.
 * Web: chrome (nav / tab bar) uses CSS media queries in `+html.tsx`. Layout props
 * stay SSR-stable (no post-hydrate column/nav flips → no desktop CLS).
 */
export function useResponsive() {
  const native = useWindowDimensions();

  const webWidth = useSyncExternalStore(
    subscribeWidth,
    () => (typeof window !== 'undefined' ? window.innerWidth : SSR_WIDTH),
    () => SSR_WIDTH,
  );
  const webHeight = useSyncExternalStore(
    subscribeHeight,
    () => (typeof window !== 'undefined' ? window.innerHeight : SSR_HEIGHT),
    () => SSR_HEIGHT,
  );

  const width = Platform.OS === 'web' ? webWidth : native.width;
  const height = Platform.OS === 'web' ? webHeight : native.height;

  if (Platform.OS === 'web') {
    // Stable mobile-first layout; DesktopNav visibility is CSS-only.
    return {
      width,
      height,
      breakpoint: 'mobile' as Breakpoint,
      isDesktop: false,
      isTablet: false,
      isMobile: true,
      columns: 1,
      contentPad: layout.gutterMobile,
      contentMaxWidth: layout.contentMax,
    };
  }

  const breakpoint: Breakpoint =
    width >= layout.desktopMin ? 'desktop' : width >= layout.tabletMin ? 'tablet' : 'mobile';
  const isDesktop = breakpoint === 'desktop';
  const isTablet = breakpoint === 'tablet';
  const isMobile = breakpoint === 'mobile';

  return {
    width,
    height,
    breakpoint,
    isDesktop,
    isTablet,
    isMobile,
    columns: isDesktop ? 3 : isTablet ? 2 : 1,
    contentPad: isDesktop ? layout.gutterDesktop : layout.gutterMobile,
    contentMaxWidth: isDesktop ? layout.contentMax : undefined,
  };
}
