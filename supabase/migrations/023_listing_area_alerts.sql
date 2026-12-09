-- Area listing alerts: email + push prefs, tokens, job queue, send budget, dedup log.
-- Delivery runs in Edge Function `notify-new-listing` (Resend free tier by default).

-- ---------------------------------------------------------------------------
-- Profile notification preferences (opt-out allowed; default on)
-- ---------------------------------------------------------------------------

alter table public.profiles
  add column if not exists notify_email_new_listings boolean not null default true;

alter table public.profiles
  add column if not exists notify_push_new_listings boolean not null default true;

comment on column public.profiles.notify_email_new_listings is
  'Email when a new organic listing is published in the user county (județ).';
comment on column public.profiles.notify_push_new_listings is
  'Push when a new organic listing is published in the user county (județ).';

-- ---------------------------------------------------------------------------
-- Expo push tokens (one row per device token)
-- ---------------------------------------------------------------------------

create table if not exists public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  token text not null,
  platform text not null check (platform in ('ios', 'android', 'web', 'unknown')),
  updated_at timestamptz not null default now(),
  unique (token)
);

create index if not exists push_tokens_user_id_idx on public.push_tokens (user_id);

alter table public.push_tokens enable row level security;

drop policy if exists "Users read own push tokens" on public.push_tokens;
create policy "Users read own push tokens" on public.push_tokens
  for select using (auth.uid() = user_id);

drop policy if exists "Users upsert own push tokens" on public.push_tokens;
create policy "Users upsert own push tokens" on public.push_tokens
  for insert with check (auth.uid() = user_id);

drop policy if exists "Users update own push tokens" on public.push_tokens;
create policy "Users update own push tokens" on public.push_tokens
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users delete own push tokens" on public.push_tokens;
create policy "Users delete own push tokens" on public.push_tokens
  for delete using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Alert job queue (filled by trigger; drained by Edge Function / cron)
-- ---------------------------------------------------------------------------

create table if not exists public.listing_alert_jobs (
  listing_id uuid primary key references public.listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  processed_at timestamptz,
  error text
);

create index if not exists listing_alert_jobs_pending_idx
  on public.listing_alert_jobs (created_at)
  where processed_at is null;

alter table public.listing_alert_jobs enable row level security;
-- No policies for authenticated/anon: only service role (Edge Function) reads/writes.

-- ---------------------------------------------------------------------------
-- Dedup log: one row per (listing, user, channel)
-- ---------------------------------------------------------------------------

create table if not exists public.listing_alert_log (
  id bigserial primary key,
  listing_id uuid not null references public.listings(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  channel text not null check (channel in ('email', 'push')),
  created_at timestamptz not null default now(),
  unique (listing_id, user_id, channel)
);

create index if not exists listing_alert_log_user_day_idx
  on public.listing_alert_log (user_id, channel, created_at);

alter table public.listing_alert_log enable row level security;

-- ---------------------------------------------------------------------------
-- Email send counters (protect free-tier quotas)
-- ---------------------------------------------------------------------------

create table if not exists public.email_send_counters (
  period_type text not null check (period_type in ('day', 'month')),
  period_key text not null,
  sent_count int not null default 0 check (sent_count >= 0),
  primary key (period_type, period_key)
);

alter table public.email_send_counters enable row level security;

/**
 * Atomically reserve up to `wanted` email sends within day/month caps.
 * Returns how many were reserved (0..wanted). Callers must only send that many.
 */
create or replace function public.reserve_email_sends(
  wanted int,
  day_key text,
  month_key text,
  day_limit int,
  month_limit int
)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  day_count int;
  month_count int;
  day_room int;
  month_room int;
  reserved int;
begin
  if wanted is null or wanted <= 0 then
    return 0;
  end if;

  insert into public.email_send_counters (period_type, period_key, sent_count)
  values ('day', day_key, 0)
  on conflict (period_type, period_key) do nothing;

  insert into public.email_send_counters (period_type, period_key, sent_count)
  values ('month', month_key, 0)
  on conflict (period_type, period_key) do nothing;

  select sent_count into day_count
  from public.email_send_counters
  where period_type = 'day' and period_key = day_key
  for update;

  select sent_count into month_count
  from public.email_send_counters
  where period_type = 'month' and period_key = month_key
  for update;

  day_room := greatest(0, day_limit - coalesce(day_count, 0));
  month_room := greatest(0, month_limit - coalesce(month_count, 0));
  reserved := least(wanted, day_room, month_room);

  if reserved > 0 then
    update public.email_send_counters
      set sent_count = sent_count + reserved
      where period_type = 'day' and period_key = day_key;
    update public.email_send_counters
      set sent_count = sent_count + reserved
      where period_type = 'month' and period_key = month_key;
  end if;

  return reserved;
end;
$$;

revoke all on function public.reserve_email_sends(int, text, text, int, int) from public, anon, authenticated;
grant execute on function public.reserve_email_sends(int, text, text, int, int) to service_role;

-- ---------------------------------------------------------------------------
-- Enqueue when an organic listing becomes active
-- ---------------------------------------------------------------------------

create or replace function public.enqueue_listing_area_alert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'active'
     and coalesce(new.is_seed, false) = false
     and (tg_op = 'INSERT' or old.status is distinct from 'active')
  then
    insert into public.listing_alert_jobs (listing_id)
    values (new.id)
    on conflict (listing_id) do update
      set processed_at = null,
          error = null,
          created_at = now();
  end if;
  return new;
end;
$$;

drop trigger if exists listings_enqueue_area_alert on public.listings;
create trigger listings_enqueue_area_alert
  after insert or update of status, is_seed
  on public.listings
  for each row
  execute function public.enqueue_listing_area_alert();

comment on table public.listing_alert_jobs is
  'Pending/processed area-alert jobs. Drained by Edge Function notify-new-listing.';
comment on table public.listing_alert_log is
  'Dedup + audit for listing area alerts (email/push).';
comment on table public.email_send_counters is
  'Daily/monthly email counters to stay under free-tier provider limits.';
