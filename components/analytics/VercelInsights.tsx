import { useEffect } from 'react';
import { Platform } from 'react-native';
import { usePathname } from 'expo-router';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { initBotIdClient } from '@/lib/botid/init';

/**
 * Vercel Web Analytics + Speed Insights + BotID client init (web only).
 */
export function VercelInsights() {
  if (Platform.OS !== 'web') return null;
  return <VercelInsightsWeb />;
}

function VercelInsightsWeb() {
  const pathname = usePathname();

  useEffect(() => {
    initBotIdClient();
  }, []);

  return (
    <>
      <Analytics />
      <SpeedInsights route={pathname || '/'} />
    </>
  );
}
