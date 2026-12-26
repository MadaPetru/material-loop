-- Daily holiday-campaign trigger via pg_cron + pg_net.
-- Auth uses a short-lived DB ticket (no secret stored in git or cron.job).

create table if not exists public.holiday_campaign_cron_tickets (
  token uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  used_at timestamptz
);

alter table public.holiday_campaign_cron_tickets enable row level security;
-- No client policies: only service role / security definer.

revoke all on table public.holiday_campaign_cron_tickets from public, anon, authenticated;
grant all on table public.holiday_campaign_cron_tickets to service_role;

create index if not exists holiday_campaign_cron_tickets_created_idx
  on public.holiday_campaign_cron_tickets (created_at desc);

create or replace function public.invoke_holiday_campaign_cron()
returns bigint
language plpgsql
security definer
set search_path = public, net, extensions
as $$
declare
  tok uuid;
  req_id bigint;
begin
  delete from public.holiday_campaign_cron_tickets
  where created_at < now() - interval '1 day';

  insert into public.holiday_campaign_cron_tickets default values
  returning token into tok;

  -- Long timeout: SMTP fan-out can exceed the 5s pg_net default.
  select net.http_post(
    url := 'https://aiimxsgmhtxhjgnlfvgm.supabase.co/functions/v1/holiday-campaign',
    headers := jsonb_build_object('Content-Type', 'application/json'),
    body := jsonb_build_object('cron_token', tok::text),
    timeout_milliseconds := 150000
  )
  into req_id;

  return req_id;
end;
$$;

revoke all on function public.invoke_holiday_campaign_cron() from public, anon, authenticated;
grant execute on function public.invoke_holiday_campaign_cron() to postgres, service_role;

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

  -- 10:05 UTC ≈ 12:05 Europe/Bucharest in winter (13:05 in summer).
  perform cron.schedule(
    'holiday-campaign-daily',
    '5 10 * * *',
    $cron$select public.invoke_holiday_campaign_cron();$cron$
  );
end;
$$;

comment on table public.holiday_campaign_cron_tickets is
  'One-time tokens so pg_cron can invoke holiday-campaign without embedding secrets.';
comment on function public.invoke_holiday_campaign_cron() is
  'Creates a cron ticket and POSTs to the holiday-campaign Edge Function.';
