-- Faz 13: Randevu + İşletme (tablet/kasa) + Yönetim (giderler) altyapısı.
--
-- Tüm tablolar salon_id ile tenant'a bağlı; erişim yalnızca salon admin'i
-- (admin_salon_ids claim'i) ve platform admin'e açık. Online randevu gibi
-- girişsiz akışlar tablolara doğrudan değil, sunucu tarafında service-role
-- client'ı ile yazılıyor (bkz. lib/booking/actions.ts) — bu yüzden anon için
-- hiçbir politika yok.

create extension if not exists btree_gist with schema extensions;

-- Her politikada tekrarlanan claim kontrolü tek yerde.
create or replace function public.is_salon_admin(p_salon_id uuid)
returns boolean
language sql
stable
set search_path = public
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'is_platform_admin')::boolean, false)
    or p_salon_id::text = any (
      select jsonb_array_elements_text(coalesce(auth.jwt() -> 'app_metadata' -> 'admin_salon_ids', '[]'::jsonb))
    );
$$;

-- ============ employees ============
create table public.employees (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 1 and 100),
  title text,
  phone text,
  monthly_salary numeric(10, 2) not null default 0 check (monthly_salary >= 0),
  pin_hash text,
  accepts_online boolean not null default true,
  color text not null default '#a1a1aa',
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index idx_employees_salon on public.employees (salon_id, sort_order);

-- ============ service_catalog (işlemler) ============
create table public.service_catalog (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 100),
  default_price numeric(10, 2) check (default_price is null or default_price >= 0),
  duration_min int not null default 30 check (duration_min between 5 and 600),
  show_online boolean not null default true,
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index idx_service_catalog_salon on public.service_catalog (salon_id, sort_order);

-- ============ clients (hesapsız müşteri de olabilir) ============
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 1 and 100),
  phone text,
  note text,
  user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index uq_clients_salon_phone on public.clients (salon_id, phone) where phone is not null;
create index idx_clients_salon_name on public.clients (salon_id, full_name);

-- ============ appointments ============
create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  employee_id uuid references public.employees (id) on delete set null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'scheduled'
    check (status in ('scheduled', 'arrived', 'completed', 'cancelled', 'no_show')),
  source text not null default 'phone'
    check (source in ('online', 'phone', 'walk_in', 'other')),
  note text,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  -- Aynı çalışana çakışan iki aktif randevu yazılamaz — online ve manuel
  -- akışların ikisi için de son güvence (yarış durumunda biri reddedilir).
  constraint appointments_no_overlap exclude using gist (
    employee_id with =,
    tstzrange(starts_at, ends_at) with &&
  ) where (employee_id is not null and status not in ('cancelled', 'no_show'))
);
create index idx_appointments_salon_starts on public.appointments (salon_id, starts_at);
create index idx_appointments_client on public.appointments (client_id);

create table public.appointment_services (
  appointment_id uuid not null references public.appointments (id) on delete cascade,
  service_id uuid not null references public.service_catalog (id) on delete cascade,
  salon_id uuid not null references public.salons (id) on delete cascade,
  primary key (appointment_id, service_id)
);

-- ============ visits (adisyon) ============
create table public.visits (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  appointment_id uuid references public.appointments (id) on delete set null,
  status text not null default 'open' check (status in ('open', 'paid', 'cancelled')),
  opened_at timestamptz not null default now(),
  paid_at timestamptz,
  paid_total numeric(10, 2) check (paid_total is null or paid_total >= 0),
  closed_by uuid references auth.users (id),
  check ((status = 'paid') = (paid_at is not null and paid_total is not null))
);
create index idx_visits_salon_status on public.visits (salon_id, status);
create index idx_visits_salon_paid_at on public.visits (salon_id, paid_at);
-- Bir müşterinin aynı anda tek açık adisyonu olur.
create unique index uq_visits_open_client on public.visits (client_id) where status = 'open';

create table public.visit_items (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  visit_id uuid not null references public.visits (id) on delete cascade,
  service_id uuid references public.service_catalog (id) on delete set null,
  service_name text not null,
  employee_id uuid references public.employees (id) on delete set null,
  -- system_price: kalem eklendiği andaki işlem fiyatı (snapshot, indirim raporu için).
  system_price numeric(10, 2) check (system_price is null or system_price >= 0),
  staff_price numeric(10, 2) not null check (staff_price >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_visit_items_visit on public.visit_items (visit_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  visit_id uuid not null references public.visits (id) on delete cascade,
  method text not null check (method in ('cash', 'card', 'transfer')),
  amount numeric(10, 2) not null check (amount > 0),
  created_at timestamptz not null default now()
);
create index idx_payments_visit on public.payments (visit_id);

-- ============ booking_settings ============
-- working_hours: ISO hafta günü ("1"=Pazartesi … "7"=Pazar) → {"open":"HH:MM","close":"HH:MM"} veya null (kapalı).
create table public.booking_settings (
  salon_id uuid primary key references public.salons (id) on delete cascade,
  online_enabled boolean not null default true,
  slot_minutes int not null default 30 check (slot_minutes in (10, 15, 20, 30, 60)),
  working_hours jsonb not null default '{
    "1": {"open": "09:00", "close": "20:00"},
    "2": {"open": "09:00", "close": "20:00"},
    "3": {"open": "09:00", "close": "20:00"},
    "4": {"open": "09:00", "close": "20:00"},
    "5": {"open": "09:00", "close": "20:00"},
    "6": {"open": "09:00", "close": "20:00"},
    "7": null
  }'::jsonb,
  min_notice_minutes int not null default 60 check (min_notice_minutes >= 0),
  max_days_ahead int not null default 30 check (max_days_ahead between 1 and 365),
  updated_at timestamptz not null default now()
);

create table public.closed_dates (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  date date not null,
  -- null = tüm salon kapalı; dolu = sadece o çalışan izinli.
  employee_id uuid references public.employees (id) on delete cascade,
  reason text
);
create unique index uq_closed_dates on public.closed_dates (salon_id, date, coalesce(employee_id, '00000000-0000-0000-0000-000000000000'::uuid));

-- ============ expenses (aylık giderler) ============
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  category text not null check (category in (
    'maas', 'kira', 'malzeme', 'muhasebe', 'bagkur', 'sgk', 'kdv', 'bilinmeyen', 'borc', 'diger'
  )),
  label text not null,
  amount numeric(10, 2) not null default 0 check (amount >= 0),
  employee_id uuid references public.employees (id) on delete set null,
  is_recurring boolean not null default true,
  created_at timestamptz not null default now()
);
create index idx_expenses_salon_month on public.expenses (salon_id, month);

-- Bir ayın giderlerinin "başlatıldığını" işaretler — kullanıcı tüm satırları
-- sildiğinde önceki aydan tekrar kopyalanmasın diye.
create table public.expense_months (
  salon_id uuid not null references public.salons (id) on delete cascade,
  month date not null,
  primary key (salon_id, month)
);

-- ============ salon_security ============
create table public.salon_security (
  salon_id uuid primary key references public.salons (id) on delete cascade,
  owner_pin_hash text,
  updated_at timestamptz not null default now()
);

-- ============ RLS ============
do $$
declare
  t text;
begin
  foreach t in array array[
    'employees', 'service_catalog', 'clients', 'appointments', 'appointment_services',
    'visits', 'visit_items', 'payments', 'booking_settings', 'closed_dates',
    'expenses', 'expense_months', 'salon_security'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format(
      'create policy %I on public.%I for all using (public.is_salon_admin(salon_id)) with check (public.is_salon_admin(salon_id))',
      t || '_admin_all', t
    );
  end loop;
end;
$$;

-- ============ Ayın giderlerini başlat ============
-- Ay ilk kez açıldığında: önceki ayın tekrarlayan satırları + aktif çalışan
-- maaşları kopyalanır. Ay daha önce başlatıldıysa hiçbir şey yapmaz.
create or replace function public.ensure_month_expenses(p_salon_id uuid, p_month date)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_month date := date_trunc('month', p_month)::date;
  v_prev date;
begin
  if not public.is_salon_admin(p_salon_id) then
    raise exception 'not_authorized';
  end if;

  insert into public.expense_months (salon_id, month)
  values (p_salon_id, v_month)
  on conflict do nothing;

  if not found then
    return;
  end if;

  select max(month) into v_prev
    from public.expenses
   where salon_id = p_salon_id and month < v_month;

  if v_prev is not null then
    insert into public.expenses (salon_id, month, category, label, amount, employee_id, is_recurring)
    select salon_id, v_month, category, label, amount, employee_id, true
      from public.expenses
     where salon_id = p_salon_id and month = v_prev and is_recurring and category <> 'maas';
  end if;

  insert into public.expenses (salon_id, month, category, label, amount, employee_id, is_recurring)
  select p_salon_id, v_month, 'maas', e.full_name, e.monthly_salary, e.id, true
    from public.employees e
   where e.salon_id = p_salon_id and e.is_active;
end;
$$;

grant execute on function public.ensure_month_expenses(uuid, date) to authenticated;

-- ============ Varsayılanlar (yeni salon + backfill) ============
create or replace function public.seed_salon_operations(p_salon_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.booking_settings (salon_id) values (p_salon_id)
  on conflict do nothing;

  insert into public.salon_security (salon_id) values (p_salon_id)
  on conflict do nothing;

  if not exists (select 1 from public.service_catalog where salon_id = p_salon_id) then
    insert into public.service_catalog (salon_id, name, duration_min, show_online, sort_order)
    select p_salon_id, x.name, x.duration_min, x.show_online, x.ord
      from (values
        ('Kesim', 30, true, 1),
        ('Fön', 30, true, 2),
        ('Boya', 90, true, 3),
        ('Cila', 60, true, 4),
        ('Röfle', 120, true, 5),
        ('Ombre', 150, true, 6),
        ('Topuz', 60, true, 7),
        ('Maşa', 45, true, 8),
        ('Gelin Başı', 120, true, 9),
        ('Nişan Başı', 90, true, 10),
        ('Kına Başı', 90, true, 11),
        ('Makyaj', 60, true, 12),
        ('T.V. Makyaj', 60, true, 13),
        ('Kaş', 15, true, 14),
        ('Bıyık', 10, true, 15),
        ('Manikür', 45, true, 16),
        ('Pedikür', 60, true, 17),
        ('Ağda', 30, true, 18),
        ('Keratin', 150, true, 19),
        ('Bakım', 45, true, 20),
        ('Ürün', 5, false, 21)
      ) as x(name, duration_min, show_online, ord);
  end if;
end;
$$;

revoke execute on function public.seed_salon_operations(uuid) from public, anon, authenticated;

create or replace function public.trg_seed_salon_operations()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.seed_salon_operations(new.id);
  return new;
end;
$$;

create trigger seed_salon_operations
  after insert on public.salons
  for each row execute function public.trg_seed_salon_operations();

select public.seed_salon_operations(id) from public.salons;
