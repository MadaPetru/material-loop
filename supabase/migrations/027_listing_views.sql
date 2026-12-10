-- Distinct listing views for seller analytics (today / 7d / 30d).

create table if not exists public.listing_views (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  viewer_key text not null,
  viewer_user_id uuid references public.profiles (id) on delete set null,
  viewed_on date not null default ((timezone('utc', now()))::date),
  created_at timestamptz not null default now(),
  unique (listing_id, viewer_key, viewed_on),
  constraint listing_views_viewer_key_format check (
    viewer_key ~ '^(u|a):.+'
  )
);

create index if not exists listing_views_listing_day_idx
  on public.listing_views (listing_id, viewed_on);

create index if not exists listing_views_seller_day_idx
  on public.listing_views (viewed_on);

alter table public.listing_views enable row level security;
-- No direct client policies: all access via security definer RPCs.

-- ---------------------------------------------------------------------------
-- Record a distinct view (one row per viewer per listing per UTC day)
-- ---------------------------------------------------------------------------

create or replace function public.record_listing_view(
  p_listing_id uuid,
  p_viewer_key text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_seller_id uuid;
  v_viewer_user_id uuid;
  v_key text := trim(p_viewer_key);
begin
  if p_listing_id is null or v_key is null or length(v_key) < 3 then
    return;
  end if;
  if v_key !~ '^(u|a):.+' then
    return;
  end if;

  select seller_id into v_seller_id
  from public.listings
  where id = p_listing_id
    and status <> 'removed';

  if v_seller_id is null then
    return;
  end if;

  -- Prefer authenticated uid when present; derive from key as fallback.
  v_viewer_user_id := auth.uid();
  if v_viewer_user_id is null and v_key like 'u:%' then
    begin
      v_viewer_user_id := substr(v_key, 3)::uuid;
    exception
      when others then
        v_viewer_user_id := null;
    end;
  end if;

  -- Never count the seller opening their own listing.
  if v_viewer_user_id is not null and v_viewer_user_id = v_seller_id then
    return;
  end if;
  if v_key = 'u:' || v_seller_id::text then
    return;
  end if;

  insert into public.listing_views (listing_id, viewer_key, viewer_user_id, viewed_on)
  values (
    p_listing_id,
    v_key,
    v_viewer_user_id,
    (timezone('utc', now()))::date
  )
  on conflict (listing_id, viewer_key, viewed_on) do nothing;
end;
$$;

revoke all on function public.record_listing_view(uuid, text) from public;
grant execute on function public.record_listing_view(uuid, text) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Per-listing stats (seller only)
-- ---------------------------------------------------------------------------

create or replace function public.get_listing_view_stats(p_listing_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_today date := (timezone('utc', now()))::date;
  v_today_count int := 0;
  v_days7_count int := 0;
  v_days30_count int := 0;
begin
  if v_uid is null or p_listing_id is null then
    return jsonb_build_object('today', 0, 'days7', 0, 'days30', 0);
  end if;

  if not exists (
    select 1
    from public.listings l
    where l.id = p_listing_id
      and l.seller_id = v_uid
      and l.status <> 'removed'
  ) then
    return jsonb_build_object('today', 0, 'days7', 0, 'days30', 0);
  end if;

  select count(distinct lv.viewer_key)::int into v_today_count
  from public.listing_views lv
  where lv.listing_id = p_listing_id
    and lv.viewed_on = v_today;

  select count(distinct lv.viewer_key)::int into v_days7_count
  from public.listing_views lv
  where lv.listing_id = p_listing_id
    and lv.viewed_on >= (v_today - 6);

  select count(distinct lv.viewer_key)::int into v_days30_count
  from public.listing_views lv
  where lv.listing_id = p_listing_id
    and lv.viewed_on >= (v_today - 29);

  return jsonb_build_object(
    'today', coalesce(v_today_count, 0),
    'days7', coalesce(v_days7_count, 0),
    'days30', coalesce(v_days30_count, 0)
  );
end;
$$;

revoke all on function public.get_listing_view_stats(uuid) from public;
grant execute on function public.get_listing_view_stats(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Aggregate stats across the seller's listings
-- ---------------------------------------------------------------------------

create or replace function public.get_seller_view_stats()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_today date := (timezone('utc', now()))::date;
  v_today_count int := 0;
  v_days7_count int := 0;
  v_days30_count int := 0;
begin
  if v_uid is null then
    return jsonb_build_object('today', 0, 'days7', 0, 'days30', 0);
  end if;

  select count(distinct lv.viewer_key)::int into v_today_count
  from public.listing_views lv
  join public.listings l on l.id = lv.listing_id
  where l.seller_id = v_uid
    and l.status <> 'removed'
    and lv.viewed_on = v_today;

  select count(distinct lv.viewer_key)::int into v_days7_count
  from public.listing_views lv
  join public.listings l on l.id = lv.listing_id
  where l.seller_id = v_uid
    and l.status <> 'removed'
    and lv.viewed_on >= (v_today - 6);

  select count(distinct lv.viewer_key)::int into v_days30_count
  from public.listing_views lv
  join public.listings l on l.id = lv.listing_id
  where l.seller_id = v_uid
    and l.status <> 'removed'
    and lv.viewed_on >= (v_today - 29);

  return jsonb_build_object(
    'today', coalesce(v_today_count, 0),
    'days7', coalesce(v_days7_count, 0),
    'days30', coalesce(v_days30_count, 0)
  );
end;
$$;

revoke all on function public.get_seller_view_stats() from public;
grant execute on function public.get_seller_view_stats() to authenticated, service_role;
