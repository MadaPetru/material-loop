type Bucket = { timestamps: number[] };

const buckets = new Map<string, Bucket>();

function prune(timestamps: number[], windowMs: number, now: number) {
  const cutoff = now - windowMs;
  let i = 0;
  while (i < timestamps.length && timestamps[i]! < cutoff) i += 1;
  if (i > 0) timestamps.splice(0, i);
}

/**
 * In-memory sliding-window rate limit for a single Edge isolate.
 * Key should include IP and/or user id.
 */
export function checkEdgeRateLimit(
  key: string,
  maxCount: number,
  windowMs: number,
): { ok: true } | { ok: false; retryAfterSec: number } {
  const now = Date.now();
  let bucket = buckets.get(key);
  if (!bucket) {
    bucket = { timestamps: [] };
    buckets.set(key, bucket);
  }
  prune(bucket.timestamps, windowMs, now);
  if (bucket.timestamps.length >= maxCount) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    return { ok: false, retryAfterSec };
  }
  bucket.timestamps.push(now);
  return { ok: true };
}

export function clientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return req.headers.get('cf-connecting-ip') ?? req.headers.get('x-real-ip') ?? 'unknown';
}
