-- Faz 1: Çark RPC'leri + varsayılan şablon seed verisi

-- Seçim tamamen server-side: client sadece supabase.rpc('spin_wheel', ...) çağırır,
-- ödül seçimi hiçbir zaman client'ta hesaplanmaz.
create or replace function public.spin_wheel(p_salon_id uuid)
returns public.wheel_spins
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_last_spin timestamptz;
  v_prize record;
  v_roll numeric;
  v_cumulative numeric := 0;
  v_total numeric;
  v_result public.wheel_spins;
begin
  if v_user_id is null then
    raise exception 'not_authenticated';
  end if;

  -- Aynı (salon, kullanıcı) için eşzamanlı çift-tıklama/çift-istek kilitlenir.
  perform pg_advisory_xact_lock(hashtextextended(p_salon_id::text || v_user_id::text, 0));

  select spun_at into v_last_spin
    from public.wheel_spins
   where salon_id = p_salon_id and user_id = v_user_id
   order by spun_at desc
   limit 1;

  if v_last_spin is not null and v_last_spin > now() - interval '7 days' then
    raise exception 'not_eligible_until_%', (v_last_spin + interval '7 days');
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

  insert into public.wheel_spins (salon_id, user_id, prize_id, prize_label, amount_tl)
  values (p_salon_id, v_user_id, v_prize.id, v_prize.label, v_prize.amount_tl)
  returning * into v_result;

  return v_result;
end;
$$;

revoke execute on function public.spin_wheel(uuid) from public, anon;
grant execute on function public.spin_wheel(uuid) to authenticated;

-- Salon admin geçmiş ödül tutarlarını değiştiremesin diye redemption ayrı bir
-- RPC — sadece redeemed bayrağını çevirir, prize_id/amount_tl'ye dokunmaz.
create or replace function public.mark_wheel_spin_redeemed(p_spin_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.wheel_spins
     set redeemed = true, redeemed_at = now(), redeemed_by = auth.uid()
   where id = p_spin_id
     and (
       (auth.jwt() -> 'app_metadata' ->> 'is_platform_admin')::boolean is true
       or salon_id::text = any (
         select jsonb_array_elements_text(auth.jwt() -> 'app_metadata' -> 'admin_salon_ids')
       )
     );

  if not found then
    raise exception 'not_authorized_or_not_found';
  end if;
end;
$$;

revoke execute on function public.mark_wheel_spin_redeemed(uuid) from public, anon;
grant execute on function public.mark_wheel_spin_redeemed(uuid) to authenticated;

-- Faz 3'te yeni salon oluşturulduğunda çağrılacak: wheel_prize_templates'teki
-- varsayılan dilimleri o salonun kendi wheel_prizes'ına kopyalar.
create or replace function public.provision_salon_wheel_prizes(p_salon_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not ((auth.jwt() -> 'app_metadata' ->> 'is_platform_admin')::boolean is true) then
    raise exception 'not_authorized';
  end if;

  insert into public.wheel_prizes (
    salon_id, label, amount_tl, is_empty, weight, is_display_only, sort_order, is_active
  )
  select p_salon_id, label, amount_tl, is_empty, weight, is_display_only, sort_order, is_active
  from public.wheel_prize_templates
  where is_active;
end;
$$;

revoke execute on function public.provision_salon_wheel_prizes(uuid) from public, anon;
grant execute on function public.provision_salon_wheel_prizes(uuid) to authenticated;

-- Varsayılan şablon (kullanıcıyla netleşen son yüzdeler, toplam ağırlık 1000 = %100)
insert into public.wheel_prize_templates
  (label, amount_tl, is_empty, weight, is_display_only, sort_order, is_active)
values
  ('Boş',    null, true,  100, false, 1, true),
  ('500 TL',  500, false, 300, false, 2, true),
  ('750 TL',  750, false, 300, false, 3, true),
  ('1000 TL', 1000, false, 250, false, 4, true),
  ('1500 TL', 1500, false, 40,  false, 5, true),
  ('2000 TL', 2000, false, 10,  false, 6, true),
  ('5000 TL', 5000, false, 0,   true,  7, true);
