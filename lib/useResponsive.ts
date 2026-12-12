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
 * Breakpoints for layout. On web, `useSyncExternalStore` keeps the hydration
 * pass on the SSR mobile width so React doesn't throw #418 (console error →
 * Best Practices < 100 and a heavy desktop client re-render).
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

  const breakpoint: Breakpoint =
    width >= layout.desktopMin ? 'desktop' : width >= layout.tabletMin ? 'tablet' : 'mobile';
  const isDesktop = breakpoint === 'desktop';
  const isTablet = breakpoint === 'tablet';
  const isMobile = breakpoint === 'mobile';
  const columns = isDesktop ? 3 : isTablet ? 2 : 1;
  const contentPad = isDesktop ? layout.gutterDesktop : layout.gutterMobile;
  const contentMaxWidth = isDesktop ? layout.contentMax : undefined;

  return {
    width,
    height,
    breakpoint,
    isDesktop,
    isTablet,
    isMobile,
    columns,
    contentPad,
    contentMaxWidth,
  };
}
