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
  'authorization, x-client-info, apikey, content-type, x-stats-cron-secret, x-listing-alert-secret, x-holiday-campaign-secret';

/** Vercel Preview / branch deployments for this project. */
function isVercelPreviewOrigin(origin: string): boolean {
  try {
    const { protocol, hostname } = new URL(origin);
    if (protocol !== 'https:') return false;
    if (!hostname.endsWith('.vercel.app')) return false;
    // Production alias + PR/branch previews: material-loop-*.vercel.app, *-madapetrus-projects.vercel.app
    return (
      hostname === 'materialloop.vercel.app' ||
      hostname.startsWith('material-loop-') ||
      hostname.includes('material-loop') ||
      hostname.endsWith('-madapetrus-projects.vercel.app')
    );
  } catch {
    return false;
  }
}

export function isAllowedCorsOrigin(origin: string): boolean {
  if (!origin) return false;
  return ALLOWED_ORIGINS.has(origin) || isVercelPreviewOrigin(origin);
}

export function corsHeadersFor(req: Request): Record<string, string> {
  const origin = req.headers.get('Origin') ?? '';
  const allowOrigin = isAllowedCorsOrigin(origin) ? origin : 'https://materialloop.website';
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers': ALLOW_HEADERS,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}
