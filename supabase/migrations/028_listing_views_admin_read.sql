-- Allow admins with analytics/panel to read per-listing view stats.

create or replace function public.can_read_listing_view_stats(uid uuid, p_listing_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    uid is not null
    and exists (
      select 1
      from public.listings l
      where l.id = p_listing_id
        and l.status <> 'removed'
        and (
          l.seller_id = uid
          or exists (
            select 1
            from public.profiles p
            join public.roles r on r.id = any (coalesce(p.roles, array[]::text[]))
            where p.id = uid
              and p.deactivated_at is null
              and (
                'admin.analytics' = any (coalesce(r.entitlements, array[]::text[]))
                or 'admin.panel' = any (coalesce(r.entitlements, array[]::text[]))
              )
          )
        )
    );
$$;

revoke all on function public.can_read_listing_view_stats(uuid, uuid) from public, anon, authenticated;
grant execute on function public.can_read_listing_view_stats(uuid, uuid) to authenticated, service_role;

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

  if not public.can_read_listing_view_stats(v_uid, p_listing_id) then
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
