import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

/**
 * On web, wait until the browser is idle (or timeout) before mounting
 * non-critical UI — keeps LCP/TBT free of consent/push/analytics work.
 */
export function useDeferredMount(timeoutMs = 2500) {
  const [ready, setReady] = useState(Platform.OS !== 'web');

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') {
      setReady(true);
      return;
    }
    let cancelled = false;
    const enable = () => {
      if (!cancelled) setReady(true);
    };
    const w = window as Window &
      typeof globalThis & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      };
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(enable, { timeout: timeoutMs });
      return () => {
        cancelled = true;
        w.cancelIdleCallback?.(id);
      };
    }
    const t = globalThis.setTimeout(enable, Math.min(timeoutMs, 800));
    return () => {
      cancelled = true;
      globalThis.clearTimeout(t);
    };
  }, [timeoutMs]);

  return ready;
}
