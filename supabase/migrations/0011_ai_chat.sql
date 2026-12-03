-- Meta reklam AI sohbeti (docs/meta-reklam-plan.md, Faz 3.1).
--
-- Konuşmalar, Claude'a geri gönderilecek mesaj blokları (thinking blokları
-- dahil, değiştirilmeden — geçmiş yalnız sona eklenir), kuaför onayı bekleyen
-- reklam işlemleri ve salon başına aylık token kullanımı.
--
-- Salon admini kendi satırlarını okur; tüm yazmalar sunucuda service-role
-- client'ı ile, salon sahibi doğrulandıktan sonra yapılır (lib/ai/*).

create table public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  kind text not null default 'chat' check (kind in ('chat', 'weekly_report')),
  title text not null default 'Yeni sohbet',
  -- Haftalık rapor gibi sistemin açtığı konuşmalar okunana kadar rozet gösterir
  unread boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_ai_conversations_salon on public.ai_conversations (salon_id, updated_at desc);

create table public.ai_messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.ai_conversations (id) on delete cascade,
  salon_id uuid not null references public.salons (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  -- Anthropic Messages API içerik blokları (text, tool_use, tool_result, thinking…)
  content jsonb not null,
  created_at timestamptz not null default now()
);
create index idx_ai_messages_conversation on public.ai_messages (conversation_id, id);

create table public.ai_pending_actions (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  conversation_id uuid references public.ai_conversations (id) on delete set null,
  tool_name text not null,
  input jsonb not null,
  -- Kuaföre onay kartında gösterilen sade Türkçe açıklama
  summary text not null,
  -- İşlemin günlük bütçe etkisi (TL), yoksa null
  amount_try numeric(10, 2),
  status text not null default 'pending'
    check (status in ('pending', 'rejected', 'executed', 'failed', 'expired')),
  result jsonb,
  decided_by uuid references auth.users (id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create index idx_ai_pending_actions_salon on public.ai_pending_actions (salon_id, status, created_at desc);

create table public.ai_usage (
  salon_id uuid not null references public.salons (id) on delete cascade,
  month date not null,
  input_tokens bigint not null default 0,
  output_tokens bigint not null default 0,
  cache_read_tokens bigint not null default 0,
  cache_write_tokens bigint not null default 0,
  primary key (salon_id, month)
);

-- Eşzamanlı isteklerde kaybolmasın diye tek UPDATE ile artırır.
create or replace function public.add_ai_usage(
  p_salon_id uuid,
  p_input bigint,
  p_output bigint,
  p_cache_read bigint,
  p_cache_write bigint
)
returns void
language sql
set search_path = public
as $$
  insert into public.ai_usage (salon_id, month, input_tokens, output_tokens, cache_read_tokens, cache_write_tokens)
  values (p_salon_id, date_trunc('month', now() at time zone 'Europe/Istanbul')::date, p_input, p_output, p_cache_read, p_cache_write)
  on conflict (salon_id, month) do update set
    input_tokens = ai_usage.input_tokens + excluded.input_tokens,
    output_tokens = ai_usage.output_tokens + excluded.output_tokens,
    cache_read_tokens = ai_usage.cache_read_tokens + excluded.cache_read_tokens,
    cache_write_tokens = ai_usage.cache_write_tokens + excluded.cache_write_tokens;
$$;
revoke execute on function public.add_ai_usage(uuid, bigint, bigint, bigint, bigint) from public, anon, authenticated;

do $$
declare
  t text;
begin
  foreach t in array array['ai_conversations', 'ai_messages', 'ai_pending_actions', 'ai_usage'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format(
      'create policy %I on public.%I for select using (public.is_salon_admin(salon_id))',
      t || '_admin_select', t
    );
  end loop;
end;
$$;
