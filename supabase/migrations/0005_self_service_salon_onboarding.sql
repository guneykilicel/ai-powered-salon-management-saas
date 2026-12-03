-- Faz 10: Self-servis kuaför kayıt akışı — salon sahibinin kendi kendine
-- salon oluşturabilmesi için SECURITY DEFINER RPC. salons_admin_all RLS
-- politikası INSERT'i sadece platform admin'e izin veriyor (yeni salonun id'si
-- hiçbir zaman çağıranın admin_salon_ids'inde olamaz), bu yüzden self-servis
-- oluşturma tabloya doğrudan değil bu RPC üzerinden yapılıyor — tıpkı
-- spin_wheel/provision_salon_wheel_prizes'ın yaptığı gibi yetki kontrolü
-- fonksiyon içinde yapılıyor, RLS bypass ediliyor.
--
-- provision_salon_wheel_prizes() burada ÇAĞRILAMAZ: o fonksiyon çağıranın
-- kendi JWT'sindeki is_platform_admin claim'ini kontrol ediyor (fonksiyon
-- sahibininkini değil), bu yüzden aynı wheel_prize_templates kopyalama
-- mantığı aşağıda inline tekrarlanıyor.
create or replace function public.create_salon_self_service(
  p_name text,
  p_slug text,
  p_template_id text,
  p_root_domain text
) returns public.salons
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_salon public.salons;
begin
  if v_user_id is null then
    raise exception 'not_authenticated';
  end if;

  if p_template_id not in (
    'vibrant-gradient', 'luxury-noir', 'dramatic-editorial', 'editorial-bold', 'spa-wellness'
  ) then
    raise exception 'invalid_template';
  end if;

  if p_name is null or length(trim(p_name)) = 0 or length(p_name) > 120 then
    raise exception 'invalid_name';
  end if;

  if p_slug !~ '^[a-z0-9]([a-z0-9-]{1,61}[a-z0-9])?$' then
    raise exception 'invalid_slug';
  end if;

  if p_slug = any (array[
    'admin', 'api', 'auth', 'www', 'panel', 'kaydol', 'salon-olustur', 'app',
    'static', 'assets', 'giris', 'kayit', 'hesabim', 'mail', 'ftp'
  ]) then
    raise exception 'slug_reserved';
  end if;

  if exists (select 1 from public.salons where slug = p_slug) then
    raise exception 'slug_taken';
  end if;

  insert into public.salons (name, slug, template_id, status, created_by)
  values (trim(p_name), p_slug, p_template_id, 'active', v_user_id)
  returning * into v_salon;

  insert into public.salon_admins (salon_id, user_id, role)
  values (v_salon.id, v_user_id, 'owner');

  insert into public.salon_domains (salon_id, domain, domain_type, verification_status, is_primary)
  values (v_salon.id, p_slug || '.' || p_root_domain, 'platform_subdomain', 'verified', true);

  insert into public.site_content (salon_id, content, theme)
  values (
    v_salon.id,
    jsonb_build_object(
      'version', 1,
      'hero', jsonb_build_object('headline', trim(p_name), 'cta_label', 'Hizmetlerimiz'),
      'about', jsonb_build_object('title', 'Hakkımızda', 'body', 'Salonumuz hakkında yakında burada bilgi olacak.'),
      'gallery', jsonb_build_object('title', 'Galeri', 'image_urls', '[]'::jsonb),
      'contact', jsonb_build_object('address', '', 'phone', '', 'working_hours', '[]'::jsonb)
    ),
    jsonb_build_object('primary_color', '#18181b', 'secondary_color', '#f4f4f5', 'font', 'inter')
  );

  insert into public.services (salon_id, name, price_text, sort_order)
  values
    (v_salon.id, 'Saç Kesimi', 'Fiyat için arayın', 1),
    (v_salon.id, 'Fön', 'Fiyat için arayın', 2),
    (v_salon.id, 'Saç Boyama', 'Fiyat için arayın', 3);

  insert into public.wheel_prizes (
    salon_id, label, amount_tl, is_empty, weight, is_display_only, sort_order, is_active
  )
  select v_salon.id, label, amount_tl, is_empty, weight, is_display_only, sort_order, is_active
  from public.wheel_prize_templates
  where is_active;

  return v_salon;
exception
  when unique_violation then
    raise exception 'slug_taken';
end;
$$;

revoke execute on function public.create_salon_self_service(text, text, text, text) from public, anon;
grant execute on function public.create_salon_self_service(text, text, text, text) to authenticated;
