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
 * Soft caps sized for **Gmail SMTP** (personal free ~100 recipients/day;
 * Workspace often higher). Stay under Google’s ceiling to avoid temp blocks.
 * Override via Edge secrets without redeploying logic.
 */
export type EmailBudgetConfig = {
  dayLimit: number;
  monthLimit: number;
  maxPerListing: number;
  maxPerUserPerDay: number;
};

export function loadEmailBudgetConfig(): EmailBudgetConfig {
  return {
    // Personal Gmail ~100/day → keep headroom at 80.
    dayLimit: envInt('EMAIL_DAY_LIMIT', 80),
    // ~80/day × ~25 active days, with buffer.
    monthLimit: envInt('EMAIL_MONTH_LIMIT', 2000),
    // One listing should not burn the whole daily budget.
    maxPerListing: envInt('EMAIL_MAX_PER_LISTING', 25),
    maxPerUserPerDay: envInt('EMAIL_MAX_PER_USER_PER_DAY', 3),
  };
}

/** Extract bare address from `Name <email@x>` or plain email. */
export function parseEmailAddress(from: string): string {
  const m = from.match(/<([^>]+)>/);
  return (m?.[1] || from).trim().toLowerCase();
}

/**
 * SMTP-only factory (Gmail App Password recommended).
 * Required: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM
 * Optional: EMAIL_REPLY_TO, SMTP_SECURE
 */
export function createEmailProviderFromEnv(): EmailProvider {
  const from = env('EMAIL_FROM');
  const replyTo = env('EMAIL_REPLY_TO') || parseEmailAddress(from);
  const port = envInt('SMTP_PORT', 465);
  const secureRaw = env('SMTP_SECURE');
  const secure =
    secureRaw !== ''
      ? secureRaw.toLowerCase() === 'true'
      : port === 465;

  // Google shows App Passwords as "abcd efgh ijkl mnop" — strip spaces for auth.
  const pass = env('SMTP_PASS').replace(/\s+/g, '');
  return createSmtpProvider({
    host: env('SMTP_HOST', 'smtp.gmail.com'),
    port,
    user: env('SMTP_USER'),
    pass,
    from,
    replyTo,
    secure,
  });
}

export function utcDayKey(d = new Date()) {
  return d.toISOString().slice(0, 10);
}

export function utcMonthKey(d = new Date()) {
  return d.toISOString().slice(0, 7);
}
