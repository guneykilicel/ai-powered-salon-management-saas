-- Faz 1: Çekirdek şema (tenant tabloları, index'ler)

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table public.platform_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.salons (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  status text not null default 'trial' check (status in ('active', 'suspended', 'trial')),
  template_id text not null check (
    template_id in (
      'vibrant-gradient',
      'luxury-noir',
      'dramatic-editorial',
      'editorial-bold',
      'spa-wellness'
    )
  ),
  timezone text not null default 'Europe/Istanbul',
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_salons_status on public.salons (status);

create table public.salon_admins (
  salon_id uuid not null references public.salons (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'manager')),
  created_at timestamptz not null default now(),
  primary key (salon_id, user_id)
);
create index idx_salon_admins_user_id on public.salon_admins (user_id);

create table public.salon_customers (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  unique (salon_id, user_id)
);
create index idx_salon_customers_user_id on public.salon_customers (user_id);

create table public.salon_domains (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  domain text not null unique,
  domain_type text not null check (domain_type in ('platform_subdomain', 'custom')),
  is_primary boolean not null default false,
  verification_status text not null default 'unverified' check (
    verification_status in ('unverified', 'pending', 'verified', 'error')
  ),
  vercel_verification jsonb,
  ssl_status text default 'pending',
  last_checked_at timestamptz,
  created_at timestamptz not null default now()
);
create index idx_salon_domains_salon_id on public.salon_domains (salon_id);

create table public.site_content (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null unique references public.salons (id) on delete cascade,
  content jsonb not null default '{}'::jsonb,
  theme jsonb not null default '{}'::jsonb,
  logo_url text,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id)
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  name text not null,
  description text,
  price_text text,
  image_url text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index idx_services_salon_sort on public.services (salon_id, sort_order);

-- Platform admin tarafından düzenlenen varsayılan çark şablonu.
-- Yeni salon oluşturulduğunda provision_salon_wheel_prizes() ile wheel_prizes'a kopyalanır.
create table public.wheel_prize_templates (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  amount_tl int,
  is_empty boolean not null default false,
  weight numeric not null default 0,
  is_display_only boolean not null default false,
  sort_order int not null default 0,
  is_active boolean not null default true,
  check (is_display_only = false or weight = 0)
);

-- Her salonun tamamen bağımsız, kendi düzenleyebildiği çarkı.
create table public.wheel_prizes (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  label text not null,
  amount_tl int,
  is_empty boolean not null default false,
  weight numeric not null default 0,
  is_display_only boolean not null default false,
  sort_order int not null default 0,
  is_active boolean not null default true,
  check (is_display_only = false or weight = 0)
);
create index idx_wheel_prizes_salon_id on public.wheel_prizes (salon_id);

create table public.wheel_spins (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  prize_id uuid references public.wheel_prizes (id),
  prize_label text not null,
  amount_tl int,
  spun_at timestamptz not null default now(),
  redeemed boolean not null default false,
  redeemed_at timestamptz,
  redeemed_by uuid references auth.users (id)
);
create index idx_wheel_spins_salon_user_spun_at on public.wheel_spins (salon_id, user_id, spun_at desc);
