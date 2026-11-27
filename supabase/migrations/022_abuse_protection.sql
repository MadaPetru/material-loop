-- Abuse protection: rate limits, deactivated-writer blocks, conversation integrity,
-- listing length caps, and restrict anon from reading profile contact fields.

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.is_active_profile(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = uid
      and p.deactivated_at is null
  );
$$;

revoke all on function public.is_active_profile(uuid) from public;
grant execute on function public.is_active_profile(uuid) to authenticated, anon;

-- ---------------------------------------------------------------------------
-- Rate limit buckets
-- ---------------------------------------------------------------------------

create table if not exists public.rate_limit_buckets (
  subject text not null,
  action text not null,
  window_start timestamptz not null,
  count int not null default 0 check (count >= 0),
  primary key (subject, action, window_start)
);

create index if not exists rate_limit_buckets_window_idx
  on public.rate_limit_buckets (window_start);

alter table public.rate_limit_buckets enable row level security;
-- No policies for anon/authenticated — only security definer helpers touch this table.

create or replace function public.check_rate_limit(
  p_subject text,
  p_action text,
  p_max_count int,
  p_window_seconds int
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_window_start timestamptz;
  v_count int;
begin
  if p_subject is null or length(trim(p_subject)) = 0 then
    raise exception 'rate limit: missing subject'
      using errcode = 'P0001';
  end if;
  if p_max_count < 1 or p_window_seconds < 1 then
    raise exception 'rate limit: invalid configuration'
      using errcode = 'P0001';
  end if;

  v_window_start :=
    to_timestamp(
      floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds
    );

  insert into public.rate_limit_buckets as b (subject, action, window_start, count)
  values (p_subject, p_action, v_window_start, 1)
  on conflict (subject, action, window_start)
  do update set count = b.count + 1
  returning b.count into v_count;

  if v_count > p_max_count then
    raise exception 'rate limit exceeded for %', p_action
      using errcode = 'P0001';
  end if;
end;
$$;

revoke all on function public.check_rate_limit(text, text, int, int) from public;
grant execute on function public.check_rate_limit(text, text, int, int) to authenticated;

-- Optional cleanup of old buckets (safe no-op if never scheduled).
create or replace function public.cleanup_rate_limit_buckets(p_keep_hours int default 48)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_deleted int;
begin
  delete from public.rate_limit_buckets
  where window_start < now() - make_interval(hours => greatest(p_keep_hours, 1));
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

revoke all on function public.cleanup_rate_limit_buckets(int) from public;

-- ---------------------------------------------------------------------------
-- Listing length caps
-- ---------------------------------------------------------------------------

-- Soft-trim any oversized legacy rows before adding CHECKs.
update public.listings
set title = left(title, 200)
where char_length(title) > 200;

update public.listings
set description = left(description, 10000)
where char_length(description) > 10000;

alter table public.listings drop constraint if exists listings_title_length;
alter table public.listings
  add constraint listings_title_length
  check (char_length(trim(title)) > 0 and char_length(title) <= 200);

alter table public.listings drop constraint if exists listings_description_length;
alter table public.listings
  add constraint listings_description_length
  check (char_length(trim(description)) > 0 and char_length(description) <= 10000);

-- ---------------------------------------------------------------------------
-- Rate-limit + deactivation triggers
-- ---------------------------------------------------------------------------

create or replace function public.enforce_listing_create_abuse_guards()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Service role (seeds, admin scripts) bypasses abuse guards.
  if coalesce(auth.role(), '') = 'service_role' then
    return new;
  end if;
  if not public.is_active_profile(new.seller_id) then
    raise exception 'account deactivated'
      using errcode = 'P0001';
  end if;
  if auth.uid() is distinct from new.seller_id and not public.is_admin() then
    raise exception 'permission denied'
      using errcode = '42501';
  end if;
  perform public.check_rate_limit(new.seller_id::text, 'listings.create', 5, 3600);
  return new;
end;
$$;

drop trigger if exists listings_abuse_guards on public.listings;
create trigger listings_abuse_guards
  before insert on public.listings
  for each row
  execute function public.enforce_listing_create_abuse_guards();

create or replace function public.enforce_message_create_abuse_guards()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') = 'service_role' then
    return new;
  end if;
  if not public.is_active_profile(new.sender_id) then
    raise exception 'account deactivated'
      using errcode = 'P0001';
  end if;
  if auth.uid() is distinct from new.sender_id and not public.is_admin() then
    raise exception 'permission denied'
      using errcode = '42501';
  end if;
  perform public.check_rate_limit(new.sender_id::text, 'messages.send', 30, 60);
  return new;
end;
$$;

drop trigger if exists messages_abuse_guards on public.messages;
create trigger messages_abuse_guards
  before insert on public.messages
  for each row
  execute function public.enforce_message_create_abuse_guards();

create or replace function public.enforce_conversation_create_abuse_guards()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') = 'service_role' then
    return new;
  end if;
  if not public.is_active_profile(new.buyer_id) then
    raise exception 'account deactivated'
      using errcode = 'P0001';
  end if;
  if auth.uid() is distinct from new.buyer_id and not public.is_admin() then
    raise exception 'permission denied'
      using errcode = '42501';
  end if;
  perform public.check_rate_limit(new.buyer_id::text, 'conversations.start', 10, 3600);
  return new;
end;
$$;

drop trigger if exists conversations_abuse_guards on public.conversations;
create trigger conversations_abuse_guards
  before insert on public.conversations
  for each row
  execute function public.enforce_conversation_create_abuse_guards();

-- ---------------------------------------------------------------------------
-- RLS: block deactivated writers
-- ---------------------------------------------------------------------------

drop policy if exists "Sellers insert listings" on public.listings;
create policy "Sellers insert listings" on public.listings
  for insert with check (
    seller_id = auth.uid()
    and public.is_active_profile(auth.uid())
  );

drop policy if exists "Sellers update own listings" on public.listings;
create policy "Sellers update own listings" on public.listings
  for update
  using (
    seller_id = auth.uid()
    and public.is_active_profile(auth.uid())
  )
  with check (
    seller_id = auth.uid()
    and public.is_active_profile(auth.uid())
  );

drop policy if exists "Sellers manage photos" on public.listing_photos;
create policy "Sellers manage photos" on public.listing_photos
  for all
  using (
    public.is_active_profile(auth.uid())
    and exists (
      select 1 from public.listings l
      where l.id = listing_id
        and l.seller_id = auth.uid()
    )
  )
  with check (
    public.is_active_profile(auth.uid())
    and exists (
      select 1 from public.listings l
      where l.id = listing_id
        and l.seller_id = auth.uid()
    )
  );

drop policy if exists "Users manage own favorites" on public.favorites;
create policy "Users manage own favorites" on public.favorites
  for all
  using (
    user_id = auth.uid()
    and public.is_active_profile(auth.uid())
  )
  with check (
    user_id = auth.uid()
    and public.is_active_profile(auth.uid())
  );

drop policy if exists "Buyers create conversations" on public.conversations;
create policy "Buyers create conversations" on public.conversations
  for insert with check (
    auth.uid() = buyer_id
    and buyer_id <> seller_id
    and public.is_active_profile(auth.uid())
    and exists (
      select 1
      from public.listings l
      where l.id = listing_id
        and l.seller_id = seller_id
        and l.status = 'active'
        and coalesce(l.is_seed, false) = false
    )
  );

drop policy if exists "Participants update conversations" on public.conversations;
create policy "Participants update conversations" on public.conversations
  for update
  using (
    (auth.uid() = buyer_id or auth.uid() = seller_id)
    and public.is_active_profile(auth.uid())
  )
  with check (
    (auth.uid() = buyer_id or auth.uid() = seller_id)
    and public.is_active_profile(auth.uid())
  );

drop policy if exists "Participants send messages" on public.messages;
create policy "Participants send messages" on public.messages
  for insert with check (
    auth.uid() = sender_id
    and public.is_active_profile(auth.uid())
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
    )
  );

-- ---------------------------------------------------------------------------
-- Profile PII: anon cannot select contact columns
-- ---------------------------------------------------------------------------

revoke select (email, phone, phone_verified_at) on table public.profiles from anon;

comment on table public.rate_limit_buckets is
  'Sliding fixed-window counters for write abuse protection; touched only by check_rate_limit().';
