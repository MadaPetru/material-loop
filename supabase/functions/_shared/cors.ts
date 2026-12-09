const ALLOWED_ORIGINS = new Set([
  'https://materialloop.website',
  'https://www.materialloop.website',
  'https://materialloop.vercel.app',
  'http://localhost:8081',
  'http://127.0.0.1:8081',
  'http://localhost:19006',
  'http://127.0.0.1:19006',
]);

const ALLOW_HEADERS =
  'authorization, x-client-info, apikey, content-type, x-stats-cron-secret, x-listing-alert-secret';

export function corsHeadersFor(req: Request): Record<string, string> {
  const origin = req.headers.get('Origin') ?? '';
  const allowOrigin = ALLOWED_ORIGINS.has(origin) ? origin : 'https://materialloop.website';
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers': ALLOW_HEADERS,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}
