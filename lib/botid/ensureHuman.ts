import { Platform } from 'react-native';
import { IS_DEMO } from '@/lib/config';

/**
 * Call before high-value actions on web production/preview.
 * Hits `/api/botid/check` so Vercel BotID can verify the browser session.
 * Native apps and demo mode skip (no Vercel BotID runtime there).
 */
export async function ensureHumanSession(): Promise<void> {
  if (Platform.OS !== 'web' || IS_DEMO) return;
  if (typeof window === 'undefined') return;

  // Local Expo web has no Vercel serverless `/api` — skip outside Vercel hosts.
  const host = window.location.hostname;
  const onVercel =
    host === 'materialloop.website' ||
    host === 'www.materialloop.website' ||
    host.endsWith('.vercel.app');
  if (!onVercel) return;

  const res = await fetch('/api/botid/check', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
    credentials: 'same-origin',
  });

  if (res.status === 403) {
    throw new Error('Cererea a fost blocată (protecție anti-bot). Încearcă din nou din browser.');
  }
  if (!res.ok) {
    // Fail open on misconfigured preview so humans are not locked out during rollout.
    if (__DEV__) {
      console.warn('[botid] check failed', res.status);
    }
  }
}
