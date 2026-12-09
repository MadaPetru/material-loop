import { Platform } from 'react-native';
import { usePathname } from 'expo-router';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';

/**
 * Vercel Web Analytics + Speed Insights (web only).
 * Speed Insights is a common dashboard recommendation once Analytics is on.
 */
export function VercelInsights() {
  if (Platform.OS !== 'web') return null;
  return <VercelInsightsWeb />;
}

function VercelInsightsWeb() {
  const pathname = usePathname();
  return (
    <>
      <Analytics />
      <SpeedInsights route={pathname || '/'} />
    </>
  );
}
