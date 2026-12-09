-- Email delivery settings + admin analytics RPC for free-tier / send monitoring.

-- ---------------------------------------------------------------------------
-- Singleton settings (display + budget defaults; keep in sync with Edge secrets)
-- ---------------------------------------------------------------------------

create table if not exists public.email_delivery_settings (
  id int primary key default 1 check (id = 1),
  provider text not null default 'resend',
  from_email text not null default 'MaterialLoop <mada.petru@digitalexplorer.ro>',
  day_limit int not null default 80 check (day_limit >= 0),
  month_limit int not null default 2800 check (month_limit >= 0),
  max_per_listing int not null default 40 check (max_per_listing >= 0),
  max_per_user_per_day int not null default 5 check (max_per_user_per_day >= 0),
  notes text not null default 'Resend free tier (~100/day, ~3000/month). Limits below leave headroom.',
  updated_at timestamptz not null default now()
);

alter table public.email_delivery_settings enable row level security;
-- No direct client policies: reads go through get_email_send_analytics().

insert into public.email_delivery_settings (id)
values (1)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Source on alert log (where the send came from)
-- ---------------------------------------------------------------------------

alter table public.listing_alert_log
  add column if not exists source text not null default 'listing_area_alert';

comment on column public.listing_alert_log.source is
  'Origin of the send: listing_area_alert, holiday_campaign, etc.';

create index if not exists listing_alert_log_source_created_idx
  on public.listing_alert_log (source, created_at desc);

-- ---------------------------------------------------------------------------
-- Helper: caller may view email analytics
-- ---------------------------------------------------------------------------

create or replace function public.can_view_email_analytics(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    join public.roles r on r.id = any (coalesce(p.roles, array[]::text[]))
    where p.id = uid
      and p.deactivated_at is null
      and (
        'admin.analytics' = any (coalesce(r.entitlements, array[]::text[]))
        or 'admin.panel' = any (coalesce(r.entitlements, array[]::text[]))
        or 'marketing.panel' = any (coalesce(r.entitlements, array[]::text[]))
        or 'marketing.email' = any (coalesce(r.entitlements, array[]::text[]))
      )
  );
$$;

revoke all on function public.can_view_email_analytics(uuid) from public, anon, authenticated;
grant execute on function public.can_view_email_analytics(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Analytics payload for Admin / Marketing
-- ---------------------------------------------------------------------------

create or replace function public.get_email_send_analytics()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  settings public.email_delivery_settings%rowtype;
  day_key text := to_char(timezone('utc', now()), 'YYYY-MM-DD');
  month_key text := to_char(timezone('utc', now()), 'YYYY-MM');
  day_sent int := 0;
  month_sent int := 0;
  email_total bigint := 0;
  push_total bigint := 0;
  email_today bigint := 0;
  push_today bigint := 0;
  email_7d bigint := 0;
  push_7d bigint := 0;
  pending_jobs bigint := 0;
  failed_jobs bigint := 0;
  by_source jsonb := '[]'::jsonb;
  recent jsonb := '[]'::jsonb;
begin
  if auth.uid() is null or not public.can_view_email_analytics(auth.uid()) then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  select * into settings from public.email_delivery_settings where id = 1;
  if not found then
    insert into public.email_delivery_settings (id) values (1)
    returning * into settings;
  end if;

  select coalesce(sent_count, 0) into day_sent
  from public.email_send_counters
  where period_type = 'day' and period_key = day_key;

  select coalesce(sent_count, 0) into month_sent
  from public.email_send_counters
  where period_type = 'month' and period_key = month_key;

  select
    count(*) filter (where channel = 'email'),
    count(*) filter (where channel = 'push'),
    count(*) filter (where channel = 'email' and created_at >= date_trunc('day', timezone('utc', now()))),
    count(*) filter (where channel = 'push' and created_at >= date_trunc('day', timezone('utc', now()))),
    count(*) filter (where channel = 'email' and created_at >= timezone('utc', now()) - interval '7 days'),
    count(*) filter (where channel = 'push' and created_at >= timezone('utc', now()) - interval '7 days')
  into email_total, push_total, email_today, push_today, email_7d, push_7d
  from public.listing_alert_log;

  select count(*) into pending_jobs
  from public.listing_alert_jobs
  where processed_at is null;

  select count(*) into failed_jobs
  from public.listing_alert_jobs
  where processed_at is not null and error is not null and error <> '';

  select coalesce(jsonb_agg(row_to_json(s)::jsonb order by s.send_count desc), '[]'::jsonb)
  into by_source
  from (
    select
      source,
      channel,
      count(*)::int as send_count
    from public.listing_alert_log
    group by source, channel
  ) s;

  select coalesce(jsonb_agg(row_to_json(r)::jsonb), '[]'::jsonb)
  into recent
  from (
    select
      l.id,
      l.listing_id,
      l.user_id,
      l.channel,
      l.source,
      l.created_at,
      li.title as listing_title,
      p.display_name as recipient_name
    from public.listing_alert_log l
    left join public.listings li on li.id = l.listing_id
    left join public.profiles p on p.id = l.user_id
    order by l.created_at desc
    limit 12
  ) r;

  return jsonb_build_object(
    'provider', settings.provider,
    'fromEmail', settings.from_email,
    'notes', settings.notes,
    'dayLimit', settings.day_limit,
    'monthLimit', settings.month_limit,
    'maxPerListing', settings.max_per_listing,
    'maxPerUserPerDay', settings.max_per_user_per_day,
    'dayKey', day_key,
    'monthKey', month_key,
    'daySent', coalesce(day_sent, 0),
    'monthSent', coalesce(month_sent, 0),
    'dayRemaining', greatest(0, settings.day_limit - coalesce(day_sent, 0)),
    'monthRemaining', greatest(0, settings.month_limit - coalesce(month_sent, 0)),
    'emailTotal', coalesce(email_total, 0),
    'pushTotal', coalesce(push_total, 0),
    'emailToday', coalesce(email_today, 0),
    'pushToday', coalesce(push_today, 0),
    'emailLast7Days', coalesce(email_7d, 0),
    'pushLast7Days', coalesce(push_7d, 0),
    'pendingJobs', coalesce(pending_jobs, 0),
    'failedJobs', coalesce(failed_jobs, 0),
    'bySource', coalesce(by_source, '[]'::jsonb),
    'recent', coalesce(recent, '[]'::jsonb),
    'updatedAt', settings.updated_at
  );
end;
$$;

revoke all on function public.get_email_send_analytics() from public, anon;
grant execute on function public.get_email_send_analytics() to authenticated, service_role;

comment on table public.email_delivery_settings is
  'Singleton SMTP/API delivery metadata + free-tier caps shown in Admin analytics.';
comment on function public.get_email_send_analytics() is
  'Admin/marketing email send analytics: quotas, sources, recent deliveries.';
