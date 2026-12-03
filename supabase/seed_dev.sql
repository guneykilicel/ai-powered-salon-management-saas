-- Yerel geliştirme / Faz 2 doğrulaması için örnek salon verisi.
-- Migration DEĞİL — sadece referans, execute_sql ile projeye elle uygulandı.
-- *.localhost subdomain'leri tarayıcıda otomatik 127.0.0.1'e çözülüyor.

with s1 as (
  insert into public.salons (slug, name, status, template_id)
  values ('test-salon-1', 'Test Salon Bir', 'active', 'luxury-noir')
  returning id
), s2 as (
  insert into public.salons (slug, name, status, template_id)
  values ('test-salon-2', 'Test Salon İki', 'active', 'vibrant-gradient')
  returning id
)
insert into public.salon_domains (salon_id, domain, domain_type, verification_status, is_primary)
select id, 'test1.localhost:3000', 'platform_subdomain', 'verified', true from s1
union all
select id, 'test2.localhost:3000', 'platform_subdomain', 'verified', true from s2;

-- Faz 4: 5 şablonun tümünü görsel olarak doğrulamak için test-salon-3
-- (dramatic-editorial) ve test-salon-4 (editorial-bold) eklendi, ayrıca
-- test-salon-1/2'ye gerçek site_content + services verisi verildi.
-- Tam SQL için proje geçmişindeki Faz 4 execute_sql çağrısına bakın —
-- burada sadece hangi test verisinin var olduğu özetleniyor:
--   test-salon-1 (luxury-noir)         → test1.localhost:3000
--   test-salon-2 (vibrant-gradient)    → test2.localhost:3000
--   test-salon-3 (dramatic-editorial)  → test3.localhost:3000
--   test-salon-4 (editorial-bold)      → test4.localhost:3000
--   ornek-salon  (spa-wellness)        → ornek-salon.localhost:3000 (admin panelinden oluşturuldu)

-- Faz 6: test-salon-1/2/3/4 admin panelinden değil SQL'le oluşturulduğu için
-- provision_salon_wheel_prizes() hiç çağrılmamıştı — wheel_prize_templates'i
-- bu 4 salona da kopyalıyoruz ki çark test edilebilsin.
insert into public.wheel_prizes (salon_id, label, amount_tl, is_empty, weight, is_display_only, sort_order, is_active)
select s.id, t.label, t.amount_tl, t.is_empty, t.weight, t.is_display_only, t.sort_order, t.is_active
from public.salons s
cross join public.wheel_prize_templates t
where s.slug in ('test-salon-1', 'test-salon-2', 'test-salon-3', 'test-salon-4')
and t.is_active;

-- Faz 8: /panel/domain akışını test etmek için salon admin hesabı yok, self-servis
-- kayıt (panel/giriş) ile faz8-admin@kuaforapp.example oluşturulup
-- test-salon-1'e salon_admins satırı elle eklendi.

-- Faz 9: e2e/ altındaki Playwright testleri için sabit hesaplar:
--   e2e-platform-admin@kuaforapp.example → platform_admins'e eklendi
--   faz8-admin@kuaforapp.example → yukarıdaki salon admin hesabı, e2e/salon-admin-content.spec.ts de kullanıyor
-- Not: salon-admin-content testi her koşumda test-salon-1'in site_content.hero.headline
-- alanını benzersiz bir metinle değiştirip geri almıyor — bu kasıtlı (public sayfaya
-- yansımayı doğruluyor), test-salon-1'i "temiz" bir demo olarak kullanmayın.
