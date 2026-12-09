import type { VercelRequest, VercelResponse } from '@vercel/node';
import { checkBotId } from 'botid/server';

/**
 * Soft bot gate for high-value client actions (signup, publish listing).
 * Client must list this path in initBotId({ protect }) or every request looks like a bot.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const verification = await checkBotId({
    advancedOptions: {
      // Headers required for some local / non-Next runtimes.
      headers: req.headers,
      extraAllowedHosts: [
        'materialloop.website',
        'www.materialloop.website',
        'materialloop.vercel.app',
      ],
    },
  });

  if (verification.isBot) {
    res.status(403).json({ ok: false, isBot: true, error: 'Access denied' });
    return;
  }

  res.status(200).json({ ok: true, isBot: false });
}
