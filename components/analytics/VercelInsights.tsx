import { useEffect } from 'react';
import { Platform } from 'react-native';
import { usePathname } from 'expo-router';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { useConsent } from '@/contexts/ConsentContext';
import { initBotIdClient } from '@/lib/botid/init';

/**
 * Vercel Web Analytics + Speed Insights + BotID client init (web only).
 * Analytics / Speed Insights wait for analytics consent.
 */
export function VercelInsights() {
  if (Platform.OS !== 'web') return null;
  return <VercelInsightsWeb />;
}

function VercelInsightsWeb() {
  const pathname = usePathname();
  const { ready, canLoad } = useConsent();
  const analyticsAllowed = ready && canLoad('analytics');

  useEffect(() => {
    if (!analyticsAllowed) return;
    initBotIdClient();
  }, [analyticsAllowed]);

  if (!analyticsAllowed) return null;

  return (
    <>
      <Analytics />
      <SpeedInsights route={pathname || '/'} />
    </>
  );
}
