import { createResendProvider } from './resend.ts';
import { createSmtpProvider } from './smtp.ts';
import type { EmailProvider } from './types.ts';

export type { EmailMessage, EmailProvider, EmailSendResult } from './types.ts';

function env(name: string, fallback = '') {
  return (Deno.env.get(name) ?? fallback).trim();
}

function envInt(name: string, fallback: number) {
  const raw = env(name);
  if (!raw) return fallback;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
}

/**
 * Free-tier-safe defaults sized under Resend's typical free plan
 * (~100/day, ~3_000/month). Override via Edge secrets without redeploying logic.
 */
export type EmailBudgetConfig = {
  /** Soft ceiling per UTC day (default 80). */
  dayLimit: number;
  /** Soft ceiling per UTC calendar month (default 2_800). */
  monthLimit: number;
  /** Max emails for a single listing alert fan-out (default 40). */
  maxPerListing: number;
  /** Max area-alert emails a single user may receive per UTC day (default 5). */
  maxPerUserPerDay: number;
};

export function loadEmailBudgetConfig(): EmailBudgetConfig {
  return {
    dayLimit: envInt('EMAIL_DAY_LIMIT', 80),
    monthLimit: envInt('EMAIL_MONTH_LIMIT', 2800),
    maxPerListing: envInt('EMAIL_MAX_PER_LISTING', 40),
    maxPerUserPerDay: envInt('EMAIL_MAX_PER_USER_PER_DAY', 5),
  };
}

/**
 * Factory: pick provider from EMAIL_PROVIDER without touching alert logic.
 * - resend (default): RESEND_API_KEY + EMAIL_FROM (+ optional EMAIL_REPLY_TO)
 * - smtp: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM (+ optional EMAIL_REPLY_TO)
 */
export function createEmailProviderFromEnv(): EmailProvider {
  const provider = (env('EMAIL_PROVIDER', 'resend') || 'resend').toLowerCase();
  const from = env('EMAIL_FROM') || env('RESEND_FROM_EMAIL');
  const replyTo = env('EMAIL_REPLY_TO') || env('RESEND_REPLY_TO');

  if (provider === 'smtp') {
    return createSmtpProvider({
      host: env('SMTP_HOST'),
      port: envInt('SMTP_PORT', 587),
      user: env('SMTP_USER'),
      pass: env('SMTP_PASS'),
      from,
      replyTo,
      secure: env('SMTP_SECURE', 'false').toLowerCase() === 'true',
    });
  }

  if (provider !== 'resend') {
    throw new Error(`Unsupported EMAIL_PROVIDER="${provider}". Use "resend" or "smtp".`);
  }

  return createResendProvider({
    apiKey: env('RESEND_API_KEY'),
    from,
    replyTo,
  });
}

export function utcDayKey(d = new Date()) {
  return d.toISOString().slice(0, 10);
}

export function utcMonthKey(d = new Date()) {
  return d.toISOString().slice(0, 7);
}
