-- Weekly plan and ticked shopping items kept in the account (spec 5.6).
-- Each user reads and writes only their own rows; deleting the account deletes them.

create table public.plano (
  user_id   uuid      not null references auth.users (id) on delete cascade,
  data      date      not null,
  refeicao  text      not null check (refeicao in ('almoco', 'jantar')),
  id_meal   text      not null,
  nome      text      not null,
  imagem    text      not null,
  porcoes   smallint  check (porcoes between 1 and 20),
  primary key (user_id, data, refeicao)
);

comment on table public.plano is 'Plano semanal de cada utilizador: uma receita por dia e refeição.';
comment on column public.plano.porcoes is 'Vazio nas receitas sem metadados curados (sem porções-base).';

create table public.compras_marcadas (
  user_id            uuid  not null references auth.users (id) on delete cascade,
  semana             date  not null check (extract(isodow from semana) = 1),
  chave_ingrediente  text  not null,
  primary key (user_id, semana, chave_ingrediente)
);

comment on table public.compras_marcadas is 'Itens marcados na lista de compras: a linha existe = marcado.';
comment on column public.compras_marcadas.semana is 'Segunda-feira da semana.';

alter table public.plano enable row level security;
alter table public.compras_marcadas enable row level security;

-- `(select auth.uid())` is evaluated once per query instead of once per row.
create policy "plano: ler o seu"
  on public.plano for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "plano: criar o seu"
  on public.plano for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "plano: alterar o seu"
  on public.plano for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "plano: apagar o seu"
  on public.plano for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "compras_marcadas: ler as suas"
  on public.compras_marcadas for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "compras_marcadas: criar as suas"
  on public.compras_marcadas for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "compras_marcadas: apagar as suas"
  on public.compras_marcadas for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Signed-out visitors get nothing, even with the publishable key.
revoke all on public.plano, public.compras_marcadas from anon;
grant select, insert, update, delete on public.plano to authenticated;
-- A ticked item is only added or deleted, never changed.
revoke update on public.compras_marcadas from authenticated;
grant select, insert, delete on public.compras_marcadas to authenticated;
