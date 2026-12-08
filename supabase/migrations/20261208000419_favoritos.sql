-- Favourites kept in the account (spec 5.6).
-- Each user reads and writes only their own rows; deleting the account deletes them.

create table public.favoritos (
  user_id    uuid        not null references auth.users (id) on delete cascade,
  id_meal    text        not null,
  nome       text        not null,
  imagem     text        not null,
  categoria  text,
  criado_em  timestamptz not null default now(),
  primary key (user_id, id_meal)
);

comment on table public.favoritos is 'Receitas favoritas de cada utilizador (snapshot do nome e imagem da TheMealDB).';

alter table public.favoritos enable row level security;

-- `(select auth.uid())` is evaluated once per query instead of once per row.
create policy "favoritos: ler os seus"
  on public.favoritos for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "favoritos: criar os seus"
  on public.favoritos for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

-- Needed by upsert; `ignoreDuplicates` never changes an existing row, but the check stays strict.
create policy "favoritos: alterar os seus"
  on public.favoritos for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "favoritos: apagar os seus"
  on public.favoritos for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Signed-out visitors get nothing, even with the publishable key.
revoke all on public.favoritos from anon;
grant select, insert, update, delete on public.favoritos to authenticated;
