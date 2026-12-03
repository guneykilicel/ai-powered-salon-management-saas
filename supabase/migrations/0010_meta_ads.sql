-- Meta reklam (docs/meta-reklam-plan.md, Faz 1.3) — şirketsiz ajans/partner modeli.
--
-- Salonlar reklam hesabını ve sayfasını platformun işletme portföyüne partner
-- olarak paylaşır; Meta'ya tek bir platform token'ı (env: META_SYSTEM_USER_TOKEN)
-- ile gidilir. Bu yüzden tabloda token kolonu YOK — salon başına yalnız hangi
-- hesap/sayfanın kullanılacağı ve güvenlik sınırları tutulur.
--
-- Salon admini kendi satırını okur; yazma yalnız platform admin'e açık.
-- Kuaförün "Kontrol et" akışı (Faz 2.4) erişimi Meta'dan doğruladıktan sonra
-- sunucu tarafında service-role client'ı ile yazar — böylece bir salon,
-- platformun erişemediği ya da başka salona ait bir hesap numarasını kaydedemez.

create table public.salon_meta_accounts (
  salon_id uuid primary key references public.salons (id) on delete cascade,
  ad_account_id text not null unique check (ad_account_id ~ '^act_[0-9]+$'),
  page_id text check (page_id is null or page_id ~ '^[0-9]+$'),
  ig_account_id text check (ig_account_id is null or ig_account_id ~ '^[0-9]+$'),
  currency text,
  timezone text,
  status text not null default 'pending' check (status in ('pending', 'connected', 'lost')),
  last_checked_at timestamptz,
  -- AI'nın önerebileceği günlük bütçe tavanı (hesabın para biriminde, TL)
  daily_budget_cap numeric(10, 2) not null default 300 check (daily_budget_cap > 0),
  -- Reklam hedefleme merkezi: salonlar tablosunda konum olmadığı için burada
  target_lat double precision check (target_lat is null or target_lat between -90 and 90),
  target_lng double precision check (target_lng is null or target_lng between -180 and 180),
  target_radius_km numeric(4, 1) not null default 5 check (target_radius_km between 1 and 80),
  -- Click-to-WhatsApp reklamlarının yönlendireceği salon numarası
  whatsapp_number text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.salon_meta_accounts enable row level security;
alter table public.salon_meta_accounts force row level security;

create policy salon_meta_accounts_admin_select on public.salon_meta_accounts
  for select using (public.is_salon_admin(salon_id));

create policy salon_meta_accounts_platform_write on public.salon_meta_accounts
  for all
  using ((auth.jwt() -> 'app_metadata' ->> 'is_platform_admin')::boolean is true)
  with check ((auth.jwt() -> 'app_metadata' ->> 'is_platform_admin')::boolean is true);
