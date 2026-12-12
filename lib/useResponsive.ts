import { useSyncExternalStore } from 'react';
import { Platform, useWindowDimensions } from 'react-native';
import { layout } from '@/lib/theme';

export type Breakpoint = 'mobile' | 'tablet' | 'desktop';

/** SSR hydration snapshot — mobile-first so server HTML matches first client pass. */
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
 * Breakpoints for listing grids and padding.
 * Web chrome (DesktopNav / tab bar) still uses CSS media queries in `+html.tsx`
 * so nav doesn't flash; columns follow real viewport width after hydrate.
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

  return {
    width,
    height,
    breakpoint,
    isDesktop,
    isTablet,
    isMobile,
    // Phone: 1 · tablet: 2 · desktop: 3 (search often caps at 2 via its own logic)
    columns: isDesktop ? 3 : isTablet ? 2 : 1,
    contentPad: isDesktop ? layout.gutterDesktop : layout.gutterMobile,
    contentMaxWidth: isDesktop ? layout.contentMax : undefined,
  };
}
