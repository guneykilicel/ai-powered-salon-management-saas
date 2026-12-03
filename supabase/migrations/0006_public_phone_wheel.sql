-- Faz 11: Çarkı girişsiz/herkese açık hale getirir — ad soyad + telefon
-- numarasıyla çevrilir, aynı telefon aynı gün (salonun timezone'una göre)
-- ikinci kez çeviremez. Eski hesap-bazlı haftalık akış (spin_wheel) kaldırılır;
-- iki paralel uygunluk sistemi aynı anda yaşarsa çift çevirme açığı doğar.

alter table public.wheel_spins alter column user_id drop not null;
alter table public.wheel_spins add column customer_name text;
alter table public.wheel_spins add column customer_phone text;

create index idx_wheel_spins_salon_phone_spun_at
  on public.wheel_spins (salon_id, customer_phone, spun_at desc);

drop function if exists public.spin_wheel(uuid);

create or replace function public.spin_wheel_public(
  p_salon_id uuid,
  p_name text,
  p_phone text
)
returns public.wheel_spins
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text := trim(p_name);
  v_phone text := trim(p_phone);
  v_salon_tz text;
  v_last_spin timestamptz;
  v_prize record;
  v_roll numeric;
  v_cumulative numeric := 0;
  v_total numeric;
  v_result public.wheel_spins;
begin
  if v_name = '' or char_length(v_name) > 100 then
    raise exception 'invalid_name';
  end if;

  if v_phone !~ '^\+90[0-9]{10}$' then
    raise exception 'invalid_phone';
  end if;

  select timezone into v_salon_tz from public.salons where id = p_salon_id;
  if v_salon_tz is null then
    raise exception 'salon_not_found';
  end if;

  -- Aynı (salon, telefon) için eşzamanlı çift-tıklama/çift-istek kilitlenir.
  perform pg_advisory_xact_lock(hashtextextended(p_salon_id::text || v_phone, 0));

  select spun_at into v_last_spin
    from public.wheel_spins
   where salon_id = p_salon_id and customer_phone = v_phone
   order by spun_at desc
   limit 1;

  if v_last_spin is not null
     and (v_last_spin at time zone v_salon_tz)::date = (now() at time zone v_salon_tz)::date
  then
    raise exception 'already_spun_today';
  end if;

  select sum(weight) into v_total
    from public.wheel_prizes
   where salon_id = p_salon_id and is_active and not is_display_only;

  if v_total is null or v_total <= 0 then
    raise exception 'no_active_prizes';
  end if;

  v_roll := random() * v_total;

  for v_prize in
    select * from public.wheel_prizes
     where salon_id = p_salon_id and is_active and not is_display_only
     order by sort_order
  loop
    v_cumulative := v_cumulative + v_prize.weight;
    if v_roll <= v_cumulative then
      exit;
    end if;
  end loop;

  insert into public.wheel_spins (salon_id, user_id, customer_name, customer_phone, prize_id, prize_label, amount_tl)
  values (p_salon_id, auth.uid(), v_name, v_phone, v_prize.id, v_prize.label, v_prize.amount_tl)
  returning * into v_result;

  return v_result;
end;
$$;

revoke execute on function public.spin_wheel_public(uuid, text, text) from public;
grant execute on function public.spin_wheel_public(uuid, text, text) to anon, authenticated;

-- get_salon_wheel_spins artık anonim çevirenler için auth.users join'i yapamaz —
-- doğrudan wheel_spins'e yazılan ad/telefonu döner. Dönüş satır şekli
-- değiştiği için (user_id/user_email yerine customer_name/customer_phone)
-- CREATE OR REPLACE yetmiyor, önce DROP gerekiyor.
drop function if exists public.get_salon_wheel_spins(uuid);

create or replace function public.get_salon_wheel_spins(p_salon_id uuid)
returns table (
  id uuid,
  customer_name text,
  customer_phone text,
  prize_label text,
  amount_tl int,
  spun_at timestamptz,
  redeemed boolean,
  redeemed_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not (
    (auth.jwt() -> 'app_metadata' ->> 'is_platform_admin')::boolean is true
    or p_salon_id::text = any (
      select jsonb_array_elements_text(auth.jwt() -> 'app_metadata' -> 'admin_salon_ids')
    )
  ) then
    raise exception 'not_authorized';
  end if;

  return query
    select
      ws.id,
      ws.customer_name,
      ws.customer_phone,
      ws.prize_label,
      ws.amount_tl,
      ws.spun_at,
      ws.redeemed,
      ws.redeemed_at
    from public.wheel_spins ws
    where ws.salon_id = p_salon_id
    order by ws.spun_at desc;
end;
$$;

revoke execute on function public.get_salon_wheel_spins(uuid) from public, anon;
grant execute on function public.get_salon_wheel_spins(uuid) to authenticated;
