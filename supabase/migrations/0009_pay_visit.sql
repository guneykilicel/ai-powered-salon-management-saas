-- Faz 13.5: Kasada adisyonu kapatma — ödeme satırları, adisyon durumu ve
-- bağlı randevunun "tamamlandı" yapılması tek transaction'da. İki ayrı
-- istekle yapılsaydı yarıda kalan bir hata ödemesi kayıtlı ama adisyonu açık
-- (ya da tersi) bir durum bırakabilirdi; çift dokunuşta da iki kez ödeme
-- yazılabilirdi. security invoker: RLS (is_salon_admin) aynen geçerli.
create or replace function public.pay_visit(
  p_visit_id uuid,
  p_paid_total numeric,
  p_payments jsonb
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_visit public.visits;
  v_sum numeric := 0;
  v_payment jsonb;
begin
  select * into v_visit from public.visits where id = p_visit_id for update;
  if v_visit.id is null then
    raise exception 'visit_not_found';
  end if;
  if v_visit.status <> 'open' then
    raise exception 'visit_not_open';
  end if;
  if p_paid_total is null or p_paid_total < 0 then
    raise exception 'invalid_total';
  end if;

  for v_payment in select * from jsonb_array_elements(coalesce(p_payments, '[]'::jsonb)) loop
    if (v_payment ->> 'amount')::numeric > 0 then
      insert into public.payments (salon_id, visit_id, method, amount)
      values (v_visit.salon_id, v_visit.id, v_payment ->> 'method', (v_payment ->> 'amount')::numeric);
      v_sum := v_sum + (v_payment ->> 'amount')::numeric;
    end if;
  end loop;

  if round(v_sum, 2) <> round(p_paid_total, 2) then
    raise exception 'payment_sum_mismatch';
  end if;

  update public.visits
     set status = 'paid', paid_at = now(), paid_total = p_paid_total, closed_by = auth.uid()
   where id = v_visit.id;

  if v_visit.appointment_id is not null then
    update public.appointments set status = 'completed' where id = v_visit.appointment_id;
  end if;
end;
$$;

revoke execute on function public.pay_visit(uuid, numeric, jsonb) from public, anon;
grant execute on function public.pay_visit(uuid, numeric, jsonb) to authenticated;
