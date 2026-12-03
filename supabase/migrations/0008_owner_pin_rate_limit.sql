-- Faz 13.2: Sahip PIN'ine kaba kuvvet denemesine karşı sayaç. Tablet ortak
-- kullanıldığı için 4-6 haneli PIN'in denenerek bulunması gerçek bir risk —
-- art arda hatalı denemeden sonra PIN girişi kısa süreliğine kilitlenir.
alter table public.salon_security
  add column pin_failed_count int not null default 0,
  add column pin_locked_until timestamptz;
