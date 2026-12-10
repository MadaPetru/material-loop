-- Holiday campaign fan-out: idempotent per user/year + analytics + cron notes.

create table if not exists public.holiday_campaign_sends (
  id bigserial primary key,
  campaign_key text not null,
  campaign_year int not null check (campaign_year >= 2000 and campaign_year <= 2100),
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (campaign_key, campaign_year, user_id)
);

create index if not exists holiday_campaign_sends_campaign_year_idx
  on public.holiday_campaign_sends (campaign_key, campaign_year);

create index if not exists holiday_campaign_sends_created_idx
  on public.holiday_campaign_sends (created_at desc);

alter table public.holiday_campaign_sends enable row level security;
-- No direct client policies: Edge Function uses service_role.

comment on table public.holiday_campaign_sends is
  'Idempotent log of holiday marketing emails (campaign_key + year + user).';

-- Allow listing_alert_log rows without a listing (holiday / system campaigns).
alter table public.listing_alert_log
  alter column listing_id drop not null;

-- ---------------------------------------------------------------------------
-- Refresh analytics to include holiday_campaign_sends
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
  by_source jsonb;
  recent jsonb;
begin
  if auth.uid() is null or not public.can_view_email_analytics(auth.uid()) then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  select * into settings
  from public.email_delivery_settings
  where id = 1;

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
    count(*) filter (where channel = 'email')
      + (select count(*) from public.holiday_campaign_sends),
    count(*) filter (where channel = 'push'),
    count(*) filter (where channel = 'email' and created_at >= date_trunc('day', timezone('utc', now())))
      + (
        select count(*) from public.holiday_campaign_sends
        where created_at >= date_trunc('day', timezone('utc', now()))
      ),
    count(*) filter (where channel = 'push' and created_at >= date_trunc('day', timezone('utc', now()))),
    count(*) filter (where channel = 'email' and created_at >= timezone('utc', now()) - interval '7 days')
      + (
        select count(*) from public.holiday_campaign_sends
        where created_at >= timezone('utc', now()) - interval '7 days'
      ),
    count(*) filter (where channel = 'push' and created_at >= timezone('utc', now()) - interval '7 days')
  into email_total, push_total, email_today, push_today, email_7d, push_7d
  from public.listing_alert_log
  where coalesce(source, '') <> 'holiday_campaign';

  select count(*) into pending_jobs
  from public.listing_alert_jobs
  where processed_at is null;

  select count(*) into failed_jobs
  from public.listing_alert_jobs
  where processed_at is not null and error is not null and error <> '';

  select coalesce(jsonb_agg(row_to_json(s)::jsonb order by s.send_count desc), '[]'::jsonb)
  into by_source
  from (
    select source, channel, count(*)::int as send_count
    from (
      select coalesce(source, 'listing_area_alert') as source, channel
      from public.listing_alert_log
      where coalesce(source, '') <> 'holiday_campaign'
      union all
      select 'holiday_campaign'::text, 'email'::text
      from public.holiday_campaign_sends
    ) u
    group by source, channel
  ) s;

  select coalesce(jsonb_agg(row_to_json(r)::jsonb), '[]'::jsonb)
  into recent
  from (
    select *
    from (
      select
        l.id::text as id,
        l.listing_id,
        l.user_id,
        l.channel,
        coalesce(l.source, 'listing_area_alert') as source,
        l.created_at,
        li.title as listing_title,
        p.display_name as recipient_name
      from public.listing_alert_log l
      left join public.listings li on li.id = l.listing_id
      left join public.profiles p on p.id = l.user_id
      where coalesce(l.source, '') <> 'holiday_campaign'
      union all
      select
        ('h' || h.id::text) as id,
        null::uuid as listing_id,
        h.user_id,
        'email'::text as channel,
        'holiday_campaign'::text as source,
        h.created_at,
        h.campaign_key as listing_title,
        p.display_name as recipient_name
      from public.holiday_campaign_sends h
      left join public.profiles p on p.id = h.user_id
    ) x
    order by x.created_at desc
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
