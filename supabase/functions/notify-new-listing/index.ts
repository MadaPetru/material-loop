import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { corsHeadersFor } from '../_shared/cors.ts';
import {
  createEmailProviderFromEnv,
  loadEmailBudgetConfig,
  utcDayKey,
  utcMonthKey,
  type EmailProvider,
} from '../_shared/email/index.ts';
import { checkEdgeRateLimit, clientIp } from '../_shared/rateLimit.ts';

/**
 * Area alerts: email + Expo push when an organic listing becomes active in a county.
 *
 * Auth:
 *   - Cron / queue drain: header x-listing-alert-secret (or Bearer secret)
 *   - Cron ticket: body.cron_token issued by public.invoke_listing_alert_cron()
 *   - Seller publish path: user JWT (must own the listing)
 *
 * Email via Gmail SMTP (see _shared/email). 1:1 To per recipient for area alerts.
 * Caps: EMAIL_DAY_LIMIT, EMAIL_MONTH_LIMIT, EMAIL_MAX_PER_LISTING, EMAIL_MAX_PER_USER_PER_DAY.
 */

const SITE_URL = 'https://www.materialloop.website';

type ListingRow = {
  id: string;
  title: string;
  city_id: string;
  seller_id: string;
  status: string;
  is_seed: boolean | null;
  is_free: boolean | null;
  price: number | null;
  currency: string | null;
};

type ProfileRow = {
  id: string;
  email: string | null;
  display_name: string | null;
  city_id: string | null;
  notify_email_new_listings: boolean | null;
  notify_push_new_listings: boolean | null;
  deactivated_at: string | null;
  is_seed: boolean | null;
};

type PushTokenRow = { user_id: string; token: string };

function countyIdFromCity(cityId: string) {
  const i = cityId.indexOf('-');
  return i > 0 ? cityId.slice(0, i) : cityId;
}

function authorizeSecret(req: Request) {
  const secret = Deno.env.get('LISTING_ALERT_SECRET') ?? '';
  if (!secret) return false;
  const headerSecret = req.headers.get('x-listing-alert-secret');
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
    .from('listing_alert_cron_tickets')
    .update({ used_at: new Date().toISOString() })
    .eq('token', trimmed)
    .is('used_at', null)
    .gte('created_at', cutoff)
    .select('token')
    .maybeSingle();
  if (error) throw error;
  return !!data;
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildEmail(listing: ListingRow, recipientName: string) {
  const url = `${SITE_URL}/listing/${listing.id}`;
  const priceLabel = listing.is_free
    ? 'Gratuit'
    : `${listing.price ?? 0} ${listing.currency ?? 'RON'}`;
  const subject = `Anunț nou în județul tău: ${listing.title}`;
  const text = [
    `Salut${recipientName ? ` ${recipientName}` : ''},`,
    '',
    `A apărut un anunț nou în județul tău pe MaterialLoop:`,
    listing.title,
    `Preț: ${priceLabel}`,
    '',
    `Vezi anunțul: ${url}`,
    '',
    'Poți dezactiva alertele din Profil → Editează profil.',
  ].join('\n');
  const html = `
    <div style="font-family:system-ui,sans-serif;line-height:1.5;color:#152018">
      <p>Salut${recipientName ? ` ${escapeHtml(recipientName)}` : ''},</p>
      <p>A apărut un anunț nou în <strong>județul tău</strong> pe MaterialLoop:</p>
      <p style="font-size:18px;font-weight:700">${escapeHtml(listing.title)}</p>
      <p>Preț: ${escapeHtml(priceLabel)}</p>
      <p><a href="${url}" style="color:#1F4D32">Vezi anunțul</a></p>
      <p style="color:#5A645C;font-size:13px">Poți dezactiva alertele din Profil → Editează profil.</p>
    </div>
  `;
  return { subject, text, html, url };
}

async function markJob(
  admin: SupabaseClient,
  listingId: string,
  error: string | null,
) {
  await admin
    .from('listing_alert_jobs')
    .upsert({
      listing_id: listingId,
      processed_at: new Date().toISOString(),
      error,
    });
}

async function alreadySent(
  admin: SupabaseClient,
  listingId: string,
  userId: string,
  channel: 'email' | 'push',
) {
  const { data } = await admin
    .from('listing_alert_log')
    .select('id')
    .eq('listing_id', listingId)
    .eq('user_id', userId)
    .eq('channel', channel)
    .maybeSingle();
  return !!data;
}

async function logSent(
  admin: SupabaseClient,
  listingId: string,
  userId: string,
  channel: 'email' | 'push',
  source = 'listing_area_alert',
) {
  await admin.from('listing_alert_log').upsert(
    { listing_id: listingId, user_id: userId, channel, source },
    { onConflict: 'listing_id,user_id,channel', ignoreDuplicates: true },
  );
}

async function loadDeliverySettings(admin: SupabaseClient) {
  const budget = loadEmailBudgetConfig();
  const { data } = await admin
    .from('email_delivery_settings')
    .select('provider, from_email, day_limit, month_limit, max_per_listing, max_per_user_per_day')
    .eq('id', 1)
    .maybeSingle();
  if (!data) return budget;
  return {
    dayLimit: Number(data.day_limit ?? budget.dayLimit),
    monthLimit: Number(data.month_limit ?? budget.monthLimit),
    maxPerListing: Number(data.max_per_listing ?? budget.maxPerListing),
    maxPerUserPerDay: Number(data.max_per_user_per_day ?? budget.maxPerUserPerDay),
  };
}

async function userEmailCountToday(admin: SupabaseClient, userId: string) {
  const start = `${utcDayKey()}T00:00:00.000Z`;
  const { count } = await admin
    .from('listing_alert_log')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('channel', 'email')
    .gte('created_at', start);
  return count ?? 0;
}

async function sendExpoPush(
  tokens: string[],
  title: string,
  body: string,
  data: Record<string, string>,
) {
  if (!tokens.length) return { sent: 0, receipts: [] as unknown[] };
  const messages = tokens.map((to) => ({
    to,
    sound: 'default' as const,
    title,
    body,
    data,
  }));
  const res = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Accept-Encoding': 'gzip, deflate',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(messages),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`Expo push failed (${res.status}): ${JSON.stringify(json).slice(0, 300)}`);
  }
  return { sent: tokens.length, receipts: json };
}

async function processListing(
  admin: SupabaseClient,
  email: EmailProvider | null,
  listing: ListingRow,
) {
  const budget = await loadDeliverySettings(admin);
  const county = countyIdFromCity(listing.city_id);
  if (!county) {
    await markJob(admin, listing.id, 'missing county');
    return { listingId: listing.id, emailSent: 0, pushSent: 0, skipped: 'no_county' };
  }

  const { data: profiles, error: profilesError } = await admin
    .from('profiles')
    .select(
      'id, email, display_name, city_id, notify_email_new_listings, notify_push_new_listings, deactivated_at, is_seed',
    )
    .is('deactivated_at', null)
    .neq('id', listing.seller_id);

  if (profilesError) throw profilesError;

  const recipients = ((profiles ?? []) as ProfileRow[]).filter((p) => {
    if (p.is_seed) return false;
    if (!p.city_id) return false;
    return countyIdFromCity(p.city_id) === county;
  });

  const emailCandidates: ProfileRow[] = [];
  for (const p of recipients) {
    if (!p.notify_email_new_listings) continue;
    if (!p.email || p.email.includes('@deleted.local')) continue;
    if (await alreadySent(admin, listing.id, p.id, 'email')) continue;
    const today = await userEmailCountToday(admin, p.id);
    if (today >= budget.maxPerUserPerDay) continue;
    emailCandidates.push(p);
  }

  // Cap per listing, then reserve against global free-tier budget.
  const wanted = Math.min(emailCandidates.length, budget.maxPerListing);
  let reserved = 0;
  if (wanted > 0 && email) {
    const { data: reservedData, error: reserveError } = await admin.rpc('reserve_email_sends', {
      wanted,
      day_key: utcDayKey(),
      month_key: utcMonthKey(),
      day_limit: budget.dayLimit,
      month_limit: budget.monthLimit,
    });
    if (reserveError) throw reserveError;
    reserved = Number(reservedData ?? 0);
  } else if (wanted > 0 && !email) {
    // Provider not configured — skip email, still try push.
    reserved = 0;
  }

  const toEmail = emailCandidates.slice(0, reserved);
  let emailSent = 0;
  const emailErrors: string[] = [];

  for (const p of toEmail) {
    if (!email || !p.email) continue;
    try {
      const content = buildEmail(listing, p.display_name ?? '');
      await email.send({
        to: p.email,
        subject: content.subject,
        html: content.html,
        text: content.text,
        tags: [
          { name: 'category', value: 'listing_area_alert' },
          { name: 'county', value: county },
        ],
      });
      await logSent(admin, listing.id, p.id, 'email');
      emailSent += 1;
    } catch (e) {
      emailErrors.push(e instanceof Error ? e.message : String(e));
    }
  }

  // Don't burn daily/monthly caps when SMTP rejects (e.g. BadCredentials).
  const unsent = Math.max(0, toEmail.length - emailSent);
  if (unsent > 0) {
    await admin.rpc('release_email_sends', {
      amount: unsent,
      day_key: utcDayKey(),
      month_key: utcMonthKey(),
    });
  }

  // Push: separate from SMTP quota; still dedupe + respect prefs.
  const pushRecipients = recipients.filter((p) => p.notify_push_new_listings);
  let pushSent = 0;
  if (pushRecipients.length) {
    const ids = pushRecipients.map((p) => p.id);
    const { data: tokens, error: tokenError } = await admin
      .from('push_tokens')
      .select('user_id, token')
      .in('user_id', ids);
    if (tokenError) throw tokenError;

    const byUser = new Map<string, string[]>();
    for (const row of (tokens ?? []) as PushTokenRow[]) {
      const list = byUser.get(row.user_id) ?? [];
      list.push(row.token);
      byUser.set(row.user_id, list);
    }

    const content = buildEmail(listing, '');
    const title = 'Anunț nou în județul tău';
    const body = listing.title;

    for (const p of pushRecipients) {
      if (await alreadySent(admin, listing.id, p.id, 'push')) continue;
      const userTokens = byUser.get(p.id) ?? [];
      if (!userTokens.length) continue;
      try {
        await sendExpoPush(userTokens, title, body, {
          listingId: listing.id,
          url: content.url,
        });
        await logSent(admin, listing.id, p.id, 'push');
        pushSent += 1;
      } catch (e) {
        emailErrors.push(e instanceof Error ? e.message : String(e));
      }
    }
  }

  const errSummary =
    emailErrors.length > 0 ? emailErrors.slice(0, 3).join(' | ').slice(0, 500) : null;
  // Transport/auth failure with zero delivers → keep pending so cron can retry after SMTP fix.
  const retryLater = Boolean(toEmail.length > 0 && emailSent === 0 && errSummary);
  if (retryLater) {
    await admin.from('listing_alert_jobs').upsert({
      listing_id: listing.id,
      processed_at: null,
      error: errSummary,
    });
  } else {
    await markJob(admin, listing.id, errSummary);
  }

  return {
    listingId: listing.id,
    county,
    recipients: recipients.length,
    emailCandidates: emailCandidates.length,
    emailReserved: reserved,
    emailSent,
    pushSent,
    budgetSkipped: Math.max(0, emailCandidates.length - reserved),
    retryLater,
    errors: emailErrors.slice(0, 5),
  };
}

async function loadListing(admin: SupabaseClient, listingId: string) {
  const { data, error } = await admin
    .from('listings')
    .select('id, title, city_id, seller_id, status, is_seed, is_free, price, currency')
    .eq('id', listingId)
    .maybeSingle();
  if (error) throw error;
  return data as ListingRow | null;
}

Deno.serve(async (req) => {
  const corsHeaders = {
    ...corsHeadersFor(req),
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type, x-listing-alert-secret, x-stats-cron-secret',
  };

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const ip = clientIp(req);
    const limit = checkEdgeRateLimit(`notify-new-listing:ip:${ip}`, 60, 60 * 1000);
    if (!limit.ok) {
      return new Response(JSON.stringify({ error: 'rate limit exceeded' }), {
        status: 429,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
          'Retry-After': String(limit.retryAfterSec),
        },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    if (!supabaseUrl || !serviceKey) {
      throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
    }

    const admin = createClient(supabaseUrl, serviceKey);
    const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
    const listingId =
      typeof body === 'object' && body && 'listing_id' in body
        ? String((body as { listing_id: unknown }).listing_id || '')
        : '';

    const secretOk = authorizeSecret(req);
    const cronToken =
      typeof body === 'object' && body && 'cron_token' in body
        ? String((body as { cron_token: unknown }).cron_token || '')
        : '';
    const cronOk = !secretOk && cronToken ? await consumeCronTicket(admin, cronToken) : false;
    let sellerOk = false;

    if (!secretOk && !cronOk) {
      const authHeader = req.headers.get('Authorization');
      if (!authHeader || !anonKey) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const userClient = createClient(supabaseUrl, anonKey, {
        global: { headers: { Authorization: authHeader } },
      });
      const {
        data: { user },
        error: userError,
      } = await userClient.auth.getUser();
      if (userError || !user) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if (!listingId) {
        return new Response(
          JSON.stringify({ error: 'listing_id required for user-authenticated calls' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );
      }
      const listing = await loadListing(admin, listingId);
      if (!listing || listing.seller_id !== user.id) {
        return new Response(JSON.stringify({ error: 'Forbidden' }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      sellerOk = true;
    }

    if (!secretOk && !cronOk && !sellerOk) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    let email: EmailProvider | null = null;
    try {
      email = createEmailProviderFromEnv();
    } catch {
      // Push-only mode if email secrets are missing.
      email = null;
    }

    const results: unknown[] = [];

    if (listingId && !cronOk) {
      const listing = await loadListing(admin, listingId);
      if (!listing) {
        return new Response(JSON.stringify({ error: 'Listing not found' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if (listing.status !== 'active' || listing.is_seed) {
        await markJob(admin, listing.id, 'skipped: not active organic');
        return new Response(
          JSON.stringify({ ok: true, skipped: true, reason: 'not_active_organic' }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );
      }
      // Ensure job row exists (trigger usually inserts it).
      await admin.from('listing_alert_jobs').upsert({ listing_id: listing.id });
      results.push(await processListing(admin, email, listing));
    } else {
      // Drain pending queue (cron path).
      const staleBefore = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
      const { data: jobs, error: jobsError } = await admin
        .from('listing_alert_jobs')
        .select('listing_id, created_at')
        .is('processed_at', null)
        .order('created_at', { ascending: true })
        .limit(20);
      if (jobsError) throw jobsError;

      for (const job of jobs ?? []) {
        if (String(job.created_at ?? '') < staleBefore) {
          await markJob(admin, job.listing_id as string, 'skipped: stale job');
          continue;
        }
        const listing = await loadListing(admin, job.listing_id as string);
        if (!listing || listing.status !== 'active' || listing.is_seed) {
          await markJob(admin, job.listing_id as string, 'skipped: not active organic');
          continue;
        }
        results.push(await processListing(admin, email, listing));
      }
    }

    return new Response(
      JSON.stringify({
        ok: true,
        emailProvider: email?.name ?? null,
        results,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
