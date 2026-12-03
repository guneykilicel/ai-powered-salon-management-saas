-- Faz 1: RLS politikaları + Custom Access Token Hook
-- Rol kontrolleri JWT app_metadata claim'lerinden okunur (is_platform_admin, admin_salon_ids)
-- böylece her RLS kontrolünde ayrı bir tablo sorgusu gerekmez.

create or replace function public.custom_access_token_hook(event jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  claims jsonb;
  is_admin boolean;
  admin_salons uuid[];
begin
  claims := event -> 'claims';

  select exists (
    select 1 from public.platform_admins where user_id = (event ->> 'user_id')::uuid
  ) into is_admin;

  select coalesce(array_agg(salon_id), '{}') into admin_salons
  from public.salon_admins
  where user_id = (event ->> 'user_id')::uuid;

  claims := jsonb_set(claims, '{app_metadata,is_platform_admin}', to_jsonb(coalesce(is_admin, false)));
  claims := jsonb_set(claims, '{app_metadata,admin_salon_ids}', to_jsonb(admin_salons));

  event := jsonb_set(event, '{claims}', claims);
  return event;
end;
$$;

grant execute on function public.custom_access_token_hook(jsonb) to supabase_auth_admin;
revoke execute on function public.custom_access_token_hook(jsonb) from authenticated, anon, public;

-- NOT: Bu fonksiyon yazıldı ama Supabase projesinde "Auth Hooks" olarak
-- kayıtlı DEĞİL. Dashboard'dan (Authentication > Hooks > Custom Access Token)
-- veya Management API ile manuel olarak etkinleştirilmesi gerekiyor —
-- MCP araç setinde bu config'i değiştiren bir tool yok.

-- ============ profiles ============
alter table public.profiles enable row level security;
alter table public.profiles force row level security;

create policy profiles_self_select on public.profiles
  for select using (id = (select auth.uid()));

create policy profiles_self_insert on public.profiles
  for insert with check (id = (select auth.uid()));

create policy profiles_self_update on public.profiles
  for update using (id = (select auth.uid()));

-- ============ platform_admins ============
-- Client'tan hiç erişilmiyor; sadece custom_access_token_hook (security definer) okuyor.
alter table public.platform_admins enable row level security;
alter table public.platform_admins force row level security;

-- ============ salons ============
alter table public.salons enable row level security;
alter table public.salons force row level security;

create policy salons_public_read on public.salons
  for select using (status = 'active');

create policy salons_admin_all on public.salons
  for all using (
    (auth.jwt() -> 'app_metadata' ->> 'is_platform_admin')::boolean is true
    or id::text = any (
      select jsonb_array_elements_text(auth.jwt() -> 'app_metadata' -> 'admin_salon_ids')
    )
  )
  with check (
    (auth.jwt() -> 'app_metadata' ->> 'is_platform_admin')::boolean is true
    or id::text = any (
      select jsonb_array_elements_text(auth.jwt() -> 'app_metadata' -> 'admin_salon_ids')
    )
  );

-- ============ salon_admins ============
alter table public.salon_admins enable row level security;
alter table public.salon_admins force row level security;

create policy salon_admins_read on public.salon_admins
  for select using (
    (auth.jwt() -> 'app_metadata' ->> 'is_platform_admin')::boolean is true
    or user_id = (select auth.uid())
    or salon_id::text = any (
      select jsonb_array_elements_text(auth.jwt() -> 'app_metadata' -> 'admin_salon_ids')
    )
  );

create policy salon_admins_platform_write on public.salon_admins
  for all using ((auth.jwt() -> 'app_metadata' ->> 'is_platform_admin')::boolean is true)
  with check ((auth.jwt() -> 'app_metadata' ->> 'is_platform_admin')::boolean is true);

-- ============ salon_customers ============
alter table public.salon_customers enable row level security;
alter table public.salon_customers force row level security;

create policy salon_customers_self_read on public.salon_customers
  for select using (user_id = (select auth.uid()));

create policy salon_customers_admin_read on public.salon_customers
  for select using (
    (auth.jwt() -> 'app_metadata' ->> 'is_platform_admin')::boolean is true
    or salon_id::text = any (
      select jsonb_array_elements_text(auth.jwt() -> 'app_metadata' -> 'admin_salon_ids')
    )
  );

create policy salon_customers_self_insert on public.salon_customers
  for insert with check (user_id = (select auth.uid()));

-- ============ salon_domains ============
-- Host->tenant çözümlemesi için herkes okuyabilir (proxy tarafından kullanılıyor).
alter table public.salon_domains enable row level security;
alter table public.salon_domains force row level security;

create policy salon_domains_public_read on public.salon_domains
  for select using (true);

create policy salon_domains_admin_write on public.salon_domains
  for all using (
    (auth.jwt() -> 'app_metadata' ->> 'is_platform_admin')::boolean is true
    or salon_id::text = any (
      select jsonb_array_elements_text(auth.jwt() -> 'app_metadata' -> 'admin_salon_ids')
    )
  )
  with check (
    (auth.jwt() -> 'app_metadata' ->> 'is_platform_admin')::boolean is true
    or salon_id::text = any (
      select jsonb_array_elements_text(auth.jwt() -> 'app_metadata' -> 'admin_salon_ids')
    )
  );

-- ============ site_content ============
alter table public.site_content enable row level security;
alter table public.site_content force row level security;

create policy site_content_public_read on public.site_content
  for select using (
    exists (
      select 1 from public.salons s
      where s.id = site_content.salon_id and s.status = 'active'
    )
  );

create policy site_content_admin_write on public.site_content
  for all using (
    (auth.jwt() -> 'app_metadata' ->> 'is_platform_admin')::boolean is true
    or salon_id::text = any (
      select jsonb_array_elements_text(auth.jwt() -> 'app_metadata' -> 'admin_salon_ids')
    )
  )
  with check (
    (auth.jwt() -> 'app_metadata' ->> 'is_platform_admin')::boolean is true
    or salon_id::text = any (
      select jsonb_array_elements_text(auth.jwt() -> 'app_metadata' -> 'admin_salon_ids')
    )
  );

-- ============ services ============
alter table public.services enable row level security;
alter table public.services force row level security;

create policy services_public_read on public.services
  for select using (
    is_active
    and exists (
      select 1 from public.salons s
      where s.id = services.salon_id and s.status = 'active'
    )
  );

create policy services_admin_write on public.services
  for all using (
    (auth.jwt() -> 'app_metadata' ->> 'is_platform_admin')::boolean is true
    or salon_id::text = any (
      select jsonb_array_elements_text(auth.jwt() -> 'app_metadata' -> 'admin_salon_ids')
    )
  )
  with check (
    (auth.jwt() -> 'app_metadata' ->> 'is_platform_admin')::boolean is true
    or salon_id::text = any (
      select jsonb_array_elements_text(auth.jwt() -> 'app_metadata' -> 'admin_salon_ids')
    )
  );

-- ============ wheel_prize_templates ============
-- Sadece platform admin görür/düzenler.
alter table public.wheel_prize_templates enable row level security;
alter table public.wheel_prize_templates force row level security;

create policy wheel_prize_templates_platform_admin on public.wheel_prize_templates
  for all using ((auth.jwt() -> 'app_metadata' ->> 'is_platform_admin')::boolean is true)
  with check ((auth.jwt() -> 'app_metadata' ->> 'is_platform_admin')::boolean is true);

-- ============ wheel_prizes ============
-- Salon admin KENDİ salonunun çarkındaki her alanı (metin/tutar/olasılık/
-- görünür-ama-kazanılmaz) serbestçe düzenler. is_display_only=true iken
-- weight=0 zorunluluğu yukarıdaki check kısıtıyla veritabanı seviyesinde korunur.
alter table public.wheel_prizes enable row level security;
alter table public.wheel_prizes force row level security;

create policy wheel_prizes_public_read on public.wheel_prizes
  for select using (is_active);

create policy wheel_prizes_admin_write on public.wheel_prizes
  for all using (
    (auth.jwt() -> 'app_metadata' ->> 'is_platform_admin')::boolean is true
    or salon_id::text = any (
      select jsonb_array_elements_text(auth.jwt() -> 'app_metadata' -> 'admin_salon_ids')
    )
  )
  with check (
    (auth.jwt() -> 'app_metadata' ->> 'is_platform_admin')::boolean is true
    or salon_id::text = any (
      select jsonb_array_elements_text(auth.jwt() -> 'app_metadata' -> 'admin_salon_ids')
    )
  );

-- ============ wheel_spins ============
-- Kasıtlı olarak insert/update policy YOK — yazmalar sadece spin_wheel() ve
-- mark_wheel_spin_redeemed() SECURITY DEFINER RPC'leri üzerinden yapılabilir.
alter table public.wheel_spins enable row level security;
alter table public.wheel_spins force row level security;

create policy wheel_spins_customer_read on public.wheel_spins
  for select using (user_id = (select auth.uid()));

create policy wheel_spins_salonadmin_read on public.wheel_spins
  for select using (
    (auth.jwt() -> 'app_metadata' ->> 'is_platform_admin')::boolean is true
    or salon_id::text = any (
      select jsonb_array_elements_text(auth.jwt() -> 'app_metadata' -> 'admin_salon_ids')
    )
  );
