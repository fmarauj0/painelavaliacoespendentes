-- Base compartilhada de páginas individuais do Conecta Muffato.
-- A chave por nome + matrícula permite tratar homônimos quando a matrícula estiver disponível.
create table if not exists public.conecta_links (
  nome_normalizado text not null,
  matricula_normalizada text not null default '',
  conecta_user_id text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint conecta_links_pkey primary key (nome_normalizado, matricula_normalizada),
  constraint conecta_links_user_id_check check (conecta_user_id ~ '^[0-9]+$')
);

alter table public.conecta_links enable row level security;
grant select, insert, update on table public.conecta_links to anon, authenticated;

drop policy if exists "Conecta links are readable by panel users" on public.conecta_links;
create policy "Conecta links are readable by panel users"
  on public.conecta_links for select to anon, authenticated using (true);

drop policy if exists "Conecta links can be added by panel users" on public.conecta_links;
create policy "Conecta links can be added by panel users"
  on public.conecta_links for insert to anon, authenticated with check (true);

drop policy if exists "Conecta links can be updated by panel users" on public.conecta_links;
create policy "Conecta links can be updated by panel users"
  on public.conecta_links for update to anon, authenticated using (true) with check (true);

create index if not exists conecta_links_nome_idx on public.conecta_links (nome_normalizado);
