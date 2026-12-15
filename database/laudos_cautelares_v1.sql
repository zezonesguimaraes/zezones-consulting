-- Migração proposta. NÃO executar sem validar em ambiente de teste.
-- Nenhuma tabela de estoque, autenticação ou anúncio é alterada.
begin;
create table public.laudos_cautelares (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'rascunho' check (status in ('rascunho', 'prévia')),
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and (payload->>'version') is not distinct from '1' and octet_length(payload::text) <= 9000000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index laudos_cautelares_usuario_data_idx on public.laudos_cautelares (user_id, updated_at desc);
alter table public.laudos_cautelares enable row level security;
revoke all on public.laudos_cautelares from anon, authenticated;
grant select, insert, update on public.laudos_cautelares to authenticated;
create policy "laudos_leitura_proprietario" on public.laudos_cautelares for select to authenticated using ((select auth.uid()) = user_id);
create policy "laudos_criacao_proprietario" on public.laudos_cautelares for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "laudos_alteracao_proprietario" on public.laudos_cautelares for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
commit;
