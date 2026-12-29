create table posts (
  id bigint generated always as identity primary key,
  tipo text not null check (tipo in ('culto','mes','ano','arte')),
  titulo text not null,
  data date not null,
  caminho text not null
);
alter table posts enable row level security;
create policy "todos veem" on posts for select using (true);
create policy "logado publica" on posts for insert to authenticated with check (true);
create policy "logado apaga" on posts for delete to authenticated using (true);

insert into storage.buckets (id, name, public) values ('midia','midia',true);
create policy "logado envia" on storage.objects for insert to authenticated with check (bucket_id = 'midia');
create policy "logado ve arquivos" on storage.objects for select to authenticated using (bucket_id = 'midia');
create policy "logado remove" on storage.objects for delete to authenticated using (bucket_id = 'midia');

-- libera o acesso pela API (as regras acima continuam valendo)
grant select on public.posts to anon, authenticated;
grant insert, delete on public.posts to authenticated;