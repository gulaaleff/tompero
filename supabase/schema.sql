-- Tômpero: estrutura do banco no Supabase
-- Rodar uma vez no SQL Editor do projeto.

-- 1) Dados de cada conta (receitas do caderno, fotos, coleções, eventos, listas, ajustes, perfil)
create table if not exists public.user_docs (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind       text not null,
  id         text not null,
  data       jsonb,
  updated_at timestamptz not null default now(),
  deleted    boolean not null default false,
  primary key (user_id, kind, id)
);
create index if not exists user_docs_sync on public.user_docs (user_id, updated_at);
alter table public.user_docs enable row level security;
drop policy if exists "dono le e grava" on public.user_docs;
create policy "dono le e grava" on public.user_docs
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- 2) Links compartilhados (só leitura para quem tem o link)
create table if not exists public.shares (
  code       text primary key,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tipo       text not null check (tipo in ('receita','lista')),
  titulo     text not null,
  data       jsonb not null,
  ativo      boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.shares enable row level security;
drop policy if exists "link ativo e publico" on public.shares;
create policy "link ativo e publico" on public.shares
  for select to anon, authenticated
  using (ativo or user_id = auth.uid());
drop policy if exists "dono cria" on public.shares;
create policy "dono cria" on public.shares
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "dono altera" on public.shares;
create policy "dono altera" on public.shares
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "dono apaga" on public.shares;
create policy "dono apaga" on public.shares
  for delete to authenticated using (user_id = auth.uid());

-- 3) Repositório de receitas (catálogo comum, leitura pública)
create table if not exists public.repo_recipes (
  id          text primary key,
  origem      text not null,
  id_origem   text,
  titulo      text not null,
  tipo        text,
  pais        text,
  data        jsonb not null,
  created_by  uuid default auth.uid(),
  created_at  timestamptz not null default now()
);
create index if not exists repo_recipes_titulo on public.repo_recipes (lower(titulo));
alter table public.repo_recipes enable row level security;
drop policy if exists "todos leem" on public.repo_recipes;
create policy "todos leem" on public.repo_recipes for select to anon, authenticated using (true);
drop policy if exists "contas importam" on public.repo_recipes;
create policy "contas importam" on public.repo_recipes for insert to authenticated with check (created_by = auth.uid());
drop policy if exists "quem importou atualiza" on public.repo_recipes;
create policy "quem importou atualiza" on public.repo_recipes for update to authenticated using (created_by = auth.uid());

-- 4) Fotos: bucket privado por conta + bucket público para capas de receitas compartilhadas
insert into storage.buckets (id, name, public) values ('fotos', 'fotos', false) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('publico', 'publico', true) on conflict (id) do nothing;

drop policy if exists "fotos do dono" on storage.objects;
create policy "fotos do dono" on storage.objects
  for all to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "capas publicas: dono grava" on storage.objects;
create policy "capas publicas: dono grava" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'publico' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "capas publicas: dono apaga" on storage.objects;
create policy "capas publicas: dono apaga" on storage.objects
  for delete to authenticated
  using (bucket_id = 'publico' and (storage.foldername(name))[1] = auth.uid()::text);

-- 5) Excluir a própria conta (o app apaga as fotos antes de chamar)
create or replace function public.excluir_minha_conta() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'sem sessão'; end if;
  delete from public.shares where user_id = auth.uid();
  delete from public.user_docs where user_id = auth.uid();
  update public.repo_recipes set created_by = null where created_by = auth.uid();
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.excluir_minha_conta() from public, anon;
grant execute on function public.excluir_minha_conta() to authenticated;
