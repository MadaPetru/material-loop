-- Replace placeholder contact address in stored mail templates, and make
-- remaining system email jobs actually run (holiday catch-up + listing-alert drain).

update public.marketing_ads
set
  body = replace(body, 'contact@materialloop.ro', 'mada.petru@digitalexplorer.ro'),
  updated_at = now()
where body like '%contact@materialloop.ro%';

-- Holiday campaigns: hourly trigger. The Edge Function sends only from 12:00
-- Europe/Bucharest onward, so DST cannot push the first send onto the wrong hour.
do $$
declare
  existing_id bigint;
begin
  select jobid into existing_id
  from cron.job
  where jobname = 'holiday-campaign-daily'
  limit 1;
  if existing_id is not null then
    perform cron.unschedule(existing_id);
  end if;

  select jobid into existing_id
  from cron.job
  where jobname = 'holiday-campaign-hourly'
  limit 1;
  if existing_id is not null then
    perform cron.unschedule(existing_id);
  end if;

  perform cron.schedule(
    'holiday-campaign-hourly',
    '5 * * * *',
    $cron$select public.invoke_holiday_campaign_cron();$cron$
  );
end;
$$;

-- Listing area alerts: drain the job queue if the publish-time invoke fails.
create table if not exists public.listing_alert_cron_tickets (
  token uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  used_at timestamptz
);

alter table public.listing_alert_cron_tickets enable row level security;

revoke all on table public.listing_alert_cron_tickets from public, anon, authenticated;
grant all on table public.listing_alert_cron_tickets to service_role;

create index if not exists listing_alert_cron_tickets_created_idx
  on public.listing_alert_cron_tickets (created_at desc);

create or replace function public.invoke_listing_alert_cron()
returns bigint
language plpgsql
security definer
set search_path = public, net, extensions
as $$
declare
  tok uuid;
  req_id bigint;
begin
  delete from public.listing_alert_cron_tickets
  where created_at < now() - interval '1 day';

  insert into public.listing_alert_cron_tickets default values
  returning token into tok;

  select net.http_post(
    url := 'https://aiimxsgmhtxhjgnlfvgm.supabase.co/functions/v1/notify-new-listing',
    headers := jsonb_build_object('Content-Type', 'application/json'),
    body := jsonb_build_object('cron_token', tok::text),
    timeout_milliseconds := 150000
  )
  into req_id;

  return req_id;
end;
$$;

revoke all on function public.invoke_listing_alert_cron() from public, anon, authenticated;
grant execute on function public.invoke_listing_alert_cron() to postgres, service_role;

do $$
declare
  existing_id bigint;
begin
  select jobid into existing_id
  from cron.job
  where jobname = 'listing-alert-drain'
  limit 1;
  if existing_id is not null then
    perform cron.unschedule(existing_id);
  end if;

  perform cron.schedule(
    'listing-alert-drain',
    '*/2 * * * *',
    $cron$select public.invoke_listing_alert_cron();$cron$
  );
end;
$$;

comment on table public.listing_alert_cron_tickets is
  'One-time tokens so pg_cron can drain listing alert jobs without embedding secrets.';
comment on function public.invoke_listing_alert_cron() is
  'Creates a cron ticket and POSTs to the notify-new-listing Edge Function.';
