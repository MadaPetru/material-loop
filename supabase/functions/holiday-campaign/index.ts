import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { corsHeadersFor } from '../_shared/cors.ts';
import {
  createEmailProviderFromEnv,
  loadEmailBudgetConfig,
  parseEmailAddress,
  utcDayKey,
  utcMonthKey,
  type EmailProvider,
} from '../_shared/email/index.ts';

/**
 * Holiday marketing fan-out: when a RO holiday date arrives (Europe/Bucharest),
 * email all eligible users from the matching system marketing_ads template until
 * free-tier day/month caps. Continues on following days (14-day window).
 *
 * Auth:
 * - x-holiday-campaign-secret or Bearer secret (falls back to LISTING_ALERT_SECRET)
 * - cron_token issued by public.invoke_holiday_campaign_cron()
 * - logged-in marketing/admin JWT for a single campaignKey (manual send)
 */

const SITE_URL = 'https://www.materialloop.website';
const TZ = 'Europe/Bucharest';
const SEND_WINDOW_DAYS = 14;
const HOLIDAY_KEYS = [
  'holiday_christmas',
  'holiday_new_year',
  'holiday_easter',
  'holiday_national_day',
  'holiday_labour_day',
] as const;

type HolidayKey = (typeof HOLIDAY_KEYS)[number];

type AdRow = {
  id: string;
  title: string;
  body: string;
  active: boolean;
  system: boolean;
  campaign_key: string | null;
};

type ProfileRow = {
  id: string;
  email: string | null;
  display_name: string | null;
  deactivated_at: string | null;
  is_seed: boolean | null;
};

function authorizeSecret(req: Request) {
  const secret =
    Deno.env.get('HOLIDAY_CAMPAIGN_SECRET')?.trim() ||
    Deno.env.get('LISTING_ALERT_SECRET')?.trim() ||
    '';
  if (!secret) return false;
  const headerSecret =
    req.headers.get('x-holiday-campaign-secret') || req.headers.get('x-listing-alert-secret');
  if (headerSecret && headerSecret === secret) return true;
  const auth = req.headers.get('Authorization') ?? '';
  if (auth === `Bearer ${secret}`) return true;
  return false;
}

async function consumeCronTicket(admin: SupabaseClient, token: string) {
  const trimmed = token.trim();
  if (!/^[0-9a-f-]{36}$/i.test(trimmed)) return false;
  const cutoff = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const { data, error } = await admin
    .from('holiday_campaign_cron_tickets')
    .update({ used_at: new Date().toISOString() })
    .eq('token', trimmed)
    .is('used_at', null)
    .gte('created_at', cutoff)
    .select('token')
    .maybeSingle();
  if (error) throw error;
  return !!data;
}

async function authorizeManualUser(admin: SupabaseClient, req: Request) {
  const authHeader = req.headers.get('Authorization') ?? '';
  if (!authHeader.toLowerCase().startsWith('bearer ')) return false;
  const jwt = authHeader.slice(7).trim();
  if (!jwt || authorizeSecret(req)) return false;

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  if (!supabaseUrl || !anonKey) return false;

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${jwt}` } },
  });
  const {
    data: { user },
    error: userError,
  } = await userClient.auth.getUser();
  if (userError || !user) return false;

  const { data: profile, error: profileError } = await admin
    .from('profiles')
    .select('roles, deactivated_at')
    .eq('id', user.id)
    .maybeSingle();
  if (profileError || !profile || profile.deactivated_at) return false;

  const roles = (profile.roles ?? []) as string[];
  if (!roles.length) return false;
  const { data: roleRows, error: roleError } = await admin
    .from('roles')
    .select('entitlements')
    .in('id', roles);
  if (roleError) throw roleError;

  const entitlements: string[] = [];
  for (const row of roleRows ?? []) {
    for (const e of (row.entitlements ?? []) as string[]) entitlements.push(e);
  }
  return hasSendEntitlement(entitlements);
}

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

function bucharestYmd(d = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

function bucharestHour(d = new Date()): number {
  const hour = new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ,
    hour: '2-digit',
    hourCycle: 'h23',
  }).format(d);
  return Number(hour);
}

function ymdParts(ymd: string) {
  const [y, m, d] = ymd.split('-').map(Number);
  return { y, m, d };
}

function ymdFromParts(y: number, m: number, d: number) {
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

function hasSendEntitlement(raw: string[]) {
  const entitlements = new Set<string>();
  for (const item of raw) {
    entitlements.add(item);
    if (item === 'marketing.ads') {
      entitlements.add('marketing.ads.read');
      entitlements.add('marketing.ads.write');
      entitlements.add('marketing.ads.delete');
    }
  }
  return (
    entitlements.has('marketing.email') ||
    entitlements.has('admin.panel') ||
    entitlements.has('admin.users.email')
  );
}

function addDaysYmd(ymd: string, days: number): string {
  const { y, m, d } = ymdParts(ymd);
  const utc = new Date(Date.UTC(y, m - 1, d + days));
  return ymdFromParts(utc.getUTCFullYear(), utc.getUTCMonth() + 1, utc.getUTCDate());
}

function cmpYmd(a: string, b: string) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function orthodoxEasterYmd(year: number): string {
  const a = year % 4;
  const b = year % 7;
  const c = year % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31);
  const day = ((d + e + 114) % 31) + 1;
  const julian = new Date(Date.UTC(year, month - 1, day));
  julian.setUTCDate(julian.getUTCDate() + 13);
  return ymdFromParts(julian.getUTCFullYear(), julian.getUTCMonth() + 1, julian.getUTCDate());
}

function holidayDateForYear(key: HolidayKey, year: number): string {
  switch (key) {
    case 'holiday_christmas':
      return ymdFromParts(year, 12, 25);
    case 'holiday_new_year':
      return ymdFromParts(year, 1, 1);
    case 'holiday_national_day':
      return ymdFromParts(year, 12, 1);
    case 'holiday_labour_day':
      return ymdFromParts(year, 5, 1);
    case 'holiday_easter':
      return orthodoxEasterYmd(year);
  }
}

/** Prefer the in-window year; otherwise catch up the most recent occurrence. */
function resolveCampaignYear(key: HolidayKey, todayYmd: string, forceYear?: number) {
  if (forceYear && forceYear >= 2000 && forceYear <= 2100) return forceYear;
  const todayYear = ymdParts(todayYmd).y;
  for (let y = todayYear - 1; y <= todayYear + 1; y += 1) {
    const holidayDate = holidayDateForYear(key, y);
    const windowEnd = addDaysYmd(holidayDate, SEND_WINDOW_DAYS);
    if (cmpYmd(todayYmd, holidayDate) >= 0 && cmpYmd(todayYmd, windowEnd) < 0) {
      return y;
    }
  }
  for (let y = todayYear; y >= todayYear - 1; y -= 1) {
    if (cmpYmd(todayYmd, holidayDateForYear(key, y)) >= 0) return y;
  }
  return todayYear;
}

function openCampaignsToday(todayYmd: string) {
  const todayYear = ymdParts(todayYmd).y;
  const out: { campaignKey: HolidayKey; campaignYear: number; holidayDate: string }[] = [];
  for (const key of HOLIDAY_KEYS) {
    for (let y = todayYear - 1; y <= todayYear + 1; y += 1) {
      const holidayDate = holidayDateForYear(key, y);
      const windowEnd = addDaysYmd(holidayDate, SEND_WINDOW_DAYS);
      if (cmpYmd(todayYmd, holidayDate) >= 0 && cmpYmd(todayYmd, windowEnd) < 0) {
        out.push({ campaignKey: key, campaignYear: y, holidayDate });
        break;
      }
    }
  }
  return out;
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Shared body for BCC broadcasts (no per-recipient personalization). */
function buildBroadcastMessage(ad: AdRow) {
  const greeting = 'Bună ziua,';
  const body = ad.body.trim();
  const text = `${greeting}\n\n${body}\n\n${SITE_URL}`;
  const html = `
    <div style="font-family:system-ui,sans-serif;line-height:1.5;color:#152018">
      <p>${escapeHtml(greeting)}</p>
      <div style="white-space:pre-wrap">${escapeHtml(body)}</div>
      <p style="margin-top:24px"><a href="${SITE_URL}" style="color:#1F4D32">${SITE_URL}</a></p>
    </div>
  `;
  return { subject: ad.title, text, html };
}

/** Gmail allows ~100 recipients/message; stay well under. */
const BCC_CHUNK = 40;

async function loadDeliverySettings(admin: SupabaseClient) {
  const budget = loadEmailBudgetConfig();
  const { data } = await admin
    .from('email_delivery_settings')
    .select('day_limit, month_limit')
    .eq('id', 1)
    .maybeSingle();
  if (!data) return budget;
  return {
    dayLimit: Number(data.day_limit ?? budget.dayLimit),
    monthLimit: Number(data.month_limit ?? budget.monthLimit),
    maxPerListing: budget.maxPerListing,
    maxPerUserPerDay: budget.maxPerUserPerDay,
  };
}

async function processCampaign(
  admin: SupabaseClient,
  email: EmailProvider | null,
  campaignKey: HolidayKey,
  campaignYear: number,
) {
  const { data: ad, error: adError } = await admin
    .from('marketing_ads')
    .select('id, title, body, active, system, campaign_key')
    .eq('campaign_key', campaignKey)
    .eq('system', true)
    .maybeSingle();
  if (adError) throw adError;
  if (!ad || !ad.active) {
    return {
      campaignKey,
      campaignYear,
      skipped: 'inactive_or_missing_template',
      emailSent: 0,
      remaining: 0,
    };
  }

  const { data: profiles, error: profilesError } = await admin
    .from('profiles')
    .select('id, email, display_name, deactivated_at, is_seed')
    .is('deactivated_at', null);
  if (profilesError) throw profilesError;

  const eligible = ((profiles ?? []) as ProfileRow[]).filter((p) => {
    if (p.is_seed) return false;
    if (!p.email || p.email.includes('@deleted.local')) return false;
    return true;
  });

  const { data: already, error: alreadyError } = await admin
    .from('holiday_campaign_sends')
    .select('user_id')
    .eq('campaign_key', campaignKey)
    .eq('campaign_year', campaignYear);
  if (alreadyError) throw alreadyError;

  const sentSet = new Set((already ?? []).map((r: { user_id: string }) => r.user_id));
  const candidates = eligible.filter((p) => !sentSet.has(p.id));

  if (!candidates.length) {
    return {
      campaignKey,
      campaignYear,
      skipped: 'all_sent',
      emailSent: 0,
      remaining: 0,
    };
  }

  const budget = await loadDeliverySettings(admin);
  let reserved = 0;
  if (email) {
    const { data: reservedData, error: reserveError } = await admin.rpc('reserve_email_sends', {
      wanted: candidates.length,
      day_key: utcDayKey(),
      month_key: utcMonthKey(),
      day_limit: budget.dayLimit,
      month_limit: budget.monthLimit,
    });
    if (reserveError) throw reserveError;
    reserved = Number(reservedData ?? 0);
  }

  if (reserved <= 0) {
    return {
      campaignKey,
      campaignYear,
      skipped: email ? 'quota_exhausted' : 'email_provider_missing',
      emailSent: 0,
      remaining: candidates.length,
    };
  }

  const batch = candidates.slice(0, reserved);
  let emailSent = 0;
  const errors: string[] = [];

  if (email && batch.length) {
    const content = buildBroadcastMessage(ad as AdRow);
    const visibleTo =
      parseEmailAddress(Deno.env.get('EMAIL_FROM') ?? '') ||
      (Deno.env.get('SMTP_USER') ?? '').trim().toLowerCase();
    if (!visibleTo) {
      return {
        campaignKey,
        campaignYear,
        skipped: 'missing_EMAIL_FROM_or_SMTP_USER',
        emailSent: 0,
        remaining: candidates.length,
      };
    }

    for (let i = 0; i < batch.length; i += BCC_CHUNK) {
      const chunk = batch.slice(i, i + BCC_CHUNK);
      const bcc = chunk.map((p) => p.email!).filter(Boolean);
      if (!bcc.length) continue;
      try {
        // Broadcast: To = self, recipients in BCC (privacy).
        await email.send({
          to: visibleTo,
          bcc,
          subject: content.subject,
          html: content.html,
          text: content.text,
          tags: [
            { name: 'category', value: 'holiday_campaign' },
            { name: 'campaign', value: campaignKey },
          ],
        });
        for (const p of chunk) {
          const { error: logError } = await admin.from('holiday_campaign_sends').insert({
            campaign_key: campaignKey,
            campaign_year: campaignYear,
            user_id: p.id,
          });
          if (logError && !/duplicate|unique/i.test(logError.message)) throw logError;

          await admin.from('listing_alert_log').insert({
            listing_id: null,
            user_id: p.id,
            channel: 'email',
            source: 'holiday_campaign',
          });
          emailSent += 1;
        }
      } catch (e) {
        errors.push(e instanceof Error ? e.message : String(e));
      }
    }
  }

  return {
    campaignKey,
    campaignYear,
    emailSent,
    remaining: Math.max(0, candidates.length - emailSent),
    errors: errors.slice(0, 5),
  };
}

Deno.serve(async (req) => {
  const cors = corsHeadersFor(req);
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: cors });
  }
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...cors, 'Content-Type': 'application/json' },
    });
  }
  try {
    const body = (await req.json().catch(() => ({}))) as {
      forceCampaignKey?: string;
      forceYear?: number;
      campaignKey?: string;
      cron_token?: string;
    };

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    if (!supabaseUrl || !serviceKey) {
      throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
    }
    const admin = createClient(supabaseUrl, serviceKey);

    const secretOk = authorizeSecret(req);
    const cronOk = !secretOk && body.cron_token
      ? await consumeCronTicket(admin, String(body.cron_token))
      : false;
    const manualOk = !secretOk && !cronOk ? await authorizeManualUser(admin, req) : false;

    if (!secretOk && !cronOk && !manualOk) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    if (manualOk && !body.campaignKey && !body.forceCampaignKey) {
      return new Response(JSON.stringify({ error: 'campaignKey required for manual send' }), {
        status: 400,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    let email: EmailProvider | null = null;
    try {
      email = createEmailProviderFromEnv();
    } catch {
      email = null;
    }

    const todayYmd = bucharestYmd();
    // Cron runs hourly so DST and a missed noon slot still send the same day.
    // Automatic cron waits until 12:00 Bucharest; manual/secret sends can run earlier.
    if (cronOk && bucharestHour() < 12) {
      return new Response(
        JSON.stringify({
          ok: true,
          todayYmd,
          message: 'before_send_hour',
          bucharestHour: bucharestHour(),
          results: [],
        }),
        { headers: { ...cors, 'Content-Type': 'application/json' } },
      );
    }

    let jobs = openCampaignsToday(todayYmd);

    const forcedKey = body.forceCampaignKey || (manualOk ? body.campaignKey : undefined);
    if (forcedKey && HOLIDAY_KEYS.includes(forcedKey as HolidayKey)) {
      const key = forcedKey as HolidayKey;
      const year = resolveCampaignYear(key, todayYmd, body.forceYear);
      jobs = [{ campaignKey: key, campaignYear: year, holidayDate: holidayDateForYear(key, year) }];
    } else if (manualOk) {
      return new Response(JSON.stringify({ error: 'Unknown campaignKey' }), {
        status: 400,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    if (!jobs.length) {
      return new Response(
        JSON.stringify({ ok: true, todayYmd, message: 'no_open_campaigns', results: [] }),
        { headers: { ...cors, 'Content-Type': 'application/json' } },
      );
    }

    const results = [];
    for (const job of jobs) {
      results.push(await processCampaign(admin, email, job.campaignKey, job.campaignYear));
    }

    return new Response(JSON.stringify({ ok: true, todayYmd, results }), {
      headers: { ...cors, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...cors, 'Content-Type': 'application/json' },
    });
  }
});
