-- Faz 6: Salon admin'in çark loglarını müşteri e-postasıyla birlikte
-- görebilmesi için SECURITY DEFINER RPC. wheel_spins sadece user_id
-- tutuyor; auth.users normal authenticated client'a PostgREST üzerinden
-- açık olmadığı için bu join'i server-side yapıyoruz.

create or replace function public.get_salon_wheel_spins(p_salon_id uuid)
returns table (
  id uuid,
  user_id uuid,
  user_email text,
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
      ws.user_id,
      u.email::text,
      ws.prize_label,
      ws.amount_tl,
      ws.spun_at,
      ws.redeemed,
      ws.redeemed_at
    from public.wheel_spins ws
    join auth.users u on u.id = ws.user_id
    where ws.salon_id = p_salon_id
    order by ws.spun_at desc;
end;
$$;

revoke execute on function public.get_salon_wheel_spins(uuid) from public, anon;
grant execute on function public.get_salon_wheel_spins(uuid) to authenticated;
