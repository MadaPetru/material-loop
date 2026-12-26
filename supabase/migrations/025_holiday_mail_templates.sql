-- System holiday mail templates for the Marketing tab.
-- Flagged `system = true` so marketing/admin users know the platform uses these on holidays.
-- Deletion of system rows is blocked; content/active may still be edited.

alter table public.marketing_ads
  add column if not exists system boolean not null default false;

alter table public.marketing_ads
  add column if not exists campaign_key text;

comment on column public.marketing_ads.system is
  'True for built-in templates (e.g. holiday sends). Visible in Marketing; not deletable.';
comment on column public.marketing_ads.campaign_key is
  'Stable key for system campaigns (holiday_christmas, holiday_new_year, …).';

create unique index if not exists marketing_ads_campaign_key_uidx
  on public.marketing_ads (campaign_key)
  where campaign_key is not null;

create or replace function public.prevent_delete_system_marketing_ads()
returns trigger
language plpgsql
as $$
begin
  if coalesce(old.system, false) then
    raise exception 'System marketing templates cannot be deleted.';
  end if;
  return old;
end;
$$;

drop trigger if exists marketing_ads_no_delete_system on public.marketing_ads;
create trigger marketing_ads_no_delete_system
  before delete on public.marketing_ads
  for each row
  execute function public.prevent_delete_system_marketing_ads();

create or replace function public.preserve_system_marketing_ad_flags()
returns trigger
language plpgsql
as $$
begin
  if coalesce(old.system, false) then
    new.system := true;
    new.campaign_key := old.campaign_key;
  end if;
  return new;
end;
$$;

drop trigger if exists marketing_ads_preserve_system on public.marketing_ads;
create trigger marketing_ads_preserve_system
  before update on public.marketing_ads
  for each row
  execute function public.preserve_system_marketing_ad_flags();

insert into public.marketing_ads (
  id, title, body, active, created_by, system, campaign_key, created_at, updated_at
)
values
  (
    'a1000000-0000-4000-8000-000000000101',
    '[MaterialLoop] Crăciun fericit!',
    E'Bună ziua,\n\nÎți urăm un Crăciun liniștit și plin de căldură din partea echipei MaterialLoop.\n\nMulțumim că faci parte din comunitatea care dă o a doua viață materialelor de construcții — mai puțină risipă, mai multă grijă față de șantiere și vecini.\n\nDacă ai surplus peste sărbători sau cauți materiale aproape de tine, aplicația rămâne deschisă: publică un anunț sau explorează oferta din județul tău.\n\nCrăciun fericit!\nEchipa MaterialLoop\nhttps://www.materialloop.website\nmada.petru@digitalexplorer.ro',
    true,
    null,
    true,
    'holiday_christmas',
    now(),
    now()
  ),
  (
    'a1000000-0000-4000-8000-000000000102',
    '[MaterialLoop] An Nou fericit!',
    E'Bună ziua,\n\nLa mulți ani din partea MaterialLoop! Îți dorim un an nou cu șantiere bine organizate, materiale folosite la potențial și mai puțină risipă.\n\nÎn noul an poți:\n- publica surplusul rămas pe șantier;\n- găsi materiale aproape de tine, pe județ;\n- contacta vânzători și cumpărători direct din chat.\n\nÎți mulțumim că ești alături de noi. An Nou fericit!\n\nEchipa MaterialLoop\nhttps://www.materialloop.website\nmada.petru@digitalexplorer.ro',
    true,
    null,
    true,
    'holiday_new_year',
    now(),
    now()
  ),
  (
    'a1000000-0000-4000-8000-000000000103',
    '[MaterialLoop] Paște fericit!',
    E'Bună ziua,\n\nÎți urăm un Paște liniștit, alături de cei dragi, din partea echipei MaterialLoop.\n\nSperăm ca sezonul de primăvară să-ți aducă proiecte reușite — și, dacă rămân materiale după renovări sau șantiere, le poți oferi sau vinde ușor pe platformă, ca să ajungă unde e nevoie.\n\nPaște fericit!\nEchipa MaterialLoop\nhttps://www.materialloop.website\nmada.petru@digitalexplorer.ro',
    true,
    null,
    true,
    'holiday_easter',
    now(),
    now()
  ),
  (
    'a1000000-0000-4000-8000-000000000104',
    '[MaterialLoop] La mulți ani, România! — 1 Decembrie',
    E'Bună ziua,\n\nDe Ziua Națională a României, îți transmitem un gând bun din partea MaterialLoop.\n\nConstruim împreună o comunitate locală unde materialele de construcții rămase își găsesc locul potrivit — de la un județ la altul, de la un șantier la o renovare.\n\nÎți mulțumim că faci parte din această rețea. La mulți ani, România!\n\nEchipa MaterialLoop\nhttps://www.materialloop.website\nmada.petru@digitalexplorer.ro',
    true,
    null,
    true,
    'holiday_national_day',
    now(),
    now()
  ),
  (
    'a1000000-0000-4000-8000-000000000105',
    '[MaterialLoop] Primăvară frumoasă — 1 Mai',
    E'Bună ziua,\n\nÎți urăm o primăvară energică din partea MaterialLoop!\n\nSezonul cald aduce șantiere și renovări — iar pe platformă găsești (sau oferi) materiale rămase aproape de tine: lemn, izolții, finisaje și altele.\n\nIntră în aplicație, filtrează după județ și ține risipa departe de șantier.\n\nCu drag,\nEchipa MaterialLoop\nhttps://www.materialloop.website\nmada.petru@digitalexplorer.ro',
    true,
    null,
    true,
    'holiday_labour_day',
    now(),
    now()
  )
on conflict (id) do update set
  title = excluded.title,
  body = excluded.body,
  active = excluded.active,
  system = true,
  campaign_key = excluded.campaign_key,
  updated_at = now();
