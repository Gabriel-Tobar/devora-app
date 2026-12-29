-- Devora: tabelas, RLS e buckets da etapa 1.
-- Regra geral: cada linha pertence a uma pessoa (user_id) e só ela lê ou escreve.
-- As chaves estrangeiras compostas (id, user_id) impedem apontar para a pasta,
-- o livro ou o grifo de outra pessoa, mesmo fora da RLS.

create type public.status_livro as enum ('fila', 'devorando', 'devorado', 'larguei');
create type public.resposta_dica as enum ('quero', 'ja_li', 'nao_curti');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null default '' check (char_length(nome) <= 120),
  foto_path text,
  preferencias_leitor jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  check (foto_path is null or split_part(foto_path, '/', 1) = id::text)
);

create table public.folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text not null check (char_length(btrim(nome)) between 1 and 80),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create table public.books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  folder_id uuid,
  titulo text not null check (btrim(titulo) <> ''),
  autor text not null check (btrim(autor) <> ''),
  genero text not null default '',
  paginas integer check (paginas > 0),
  status public.status_livro not null default 'fila',
  pagina_atual integer not null default 0 check (pagina_atual >= 0),
  posicao text,
  progresso numeric(5, 2) not null default 0 check (progresso between 0 and 100),
  nota smallint check (nota between 1 and 5),
  etiquetas text[] not null default '{}',
  capa_path text,
  capa_modelo text,
  arquivo_path text,
  formato text check (formato in ('epub', 'pdf', 'mobi', 'azw3', 'fb2', 'cbz', 'txt')),
  iniciado_em timestamptz,
  concluido_em timestamptz,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  -- Apagar a pasta só esvazia folder_id; o livro continua.
  foreign key (folder_id, user_id) references public.folders (id, user_id)
    on delete set null (folder_id),
  check (capa_path is null or split_part(capa_path, '/', 1) = user_id::text),
  check (arquivo_path is null or split_part(arquivo_path, '/', 1) = user_id::text)
);

create table public.highlights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  book_id uuid not null,
  texto text not null,
  cor text not null check (cor in ('#FF9A6E', '#FFD9C7', '#D2CEC7')),
  posicao text not null,
  pagina integer,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  -- Permite que a anotação confira se o grifo é do mesmo livro.
  unique (id, book_id, user_id),
  foreign key (book_id, user_id) references public.books (id, user_id) on delete cascade
);

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  book_id uuid not null,
  highlight_id uuid,
  texto text not null check (btrim(texto) <> ''),
  pagina integer,
  created_at timestamptz not null default now(),
  foreign key (book_id, user_id) references public.books (id, user_id) on delete cascade,
  foreign key (highlight_id, book_id, user_id)
    references public.highlights (id, book_id, user_id) on delete set null (highlight_id)
);

create table public.recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  titulo text not null,
  autor text not null,
  motivo text not null,
  capa_url text,
  google_books_id text,
  resposta public.resposta_dica,
  respondida_em timestamptz,
  created_at timestamptz not null default now()
);

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint text not null unique,
  chaves jsonb not null,
  created_at timestamptz not null default now()
);

create index folders_user_id_idx on public.folders (user_id);
create index books_user_status_idx on public.books (user_id, status);
create index books_folder_idx on public.books (folder_id, user_id);
create index highlights_user_idx on public.highlights (user_id, created_at desc);
create index highlights_book_idx on public.highlights (book_id, user_id);
create index notes_user_idx on public.notes (user_id, created_at desc);
create index notes_book_idx on public.notes (book_id, user_id);
create index notes_highlight_idx on public.notes (highlight_id, book_id, user_id);
create index recommendations_user_idx on public.recommendations (user_id, created_at desc);
create index push_subscriptions_user_idx on public.push_subscriptions (user_id);

-- RLS ------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.folders enable row level security;
alter table public.books enable row level security;
alter table public.highlights enable row level security;
alter table public.notes enable row level security;
alter table public.recommendations enable row level security;
alter table public.push_subscriptions enable row level security;

-- Quem não entrou não tem acesso a nada.
revoke all on all tables in schema public from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke execute on functions from anon, authenticated;

-- O perfil nasce com a conta (gatilho abaixo): a pessoa só lê e edita.
grant select on public.profiles to authenticated;
grant update (nome, foto_path, preferencias_leitor) on public.profiles to authenticated;
grant select, insert, update, delete on
  public.folders, public.books, public.highlights, public.notes,
  public.recommendations, public.push_subscriptions
  to authenticated;

create policy "le o proprio perfil" on public.profiles for select to authenticated
  using ((select auth.uid()) = id);
create policy "edita o proprio perfil" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "so a dona ou o dono" on public.folders for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "so a dona ou o dono" on public.books for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "so a dona ou o dono" on public.highlights for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "so a dona ou o dono" on public.notes for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "so a dona ou o dono" on public.recommendations for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "so a dona ou o dono" on public.push_subscriptions for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Perfil automático ------------------------------------------------------------

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- security definer é necessário: o gatilho roda como supabase_auth_admin.
-- Fica fora do schema exposto e só pode ser chamado pelo gatilho.
create function private.criar_perfil() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, nome)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'nome', ''), 120))
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function private.criar_perfil() from public, anon, authenticated;

create trigger criar_perfil after insert on auth.users
  for each row execute function private.criar_perfil();

-- Storage ----------------------------------------------------------------------
-- 50 MB é o teto por arquivo do plano gratuito.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('livros', 'livros', false, 52428800, null),
  ('capas', 'capas', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('fotos', 'fotos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

create policy "devora le os proprios arquivos" on storage.objects for select to authenticated
  using (bucket_id in ('livros', 'capas', 'fotos')
    and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "devora envia para a propria pasta" on storage.objects for insert to authenticated
  with check (bucket_id in ('livros', 'capas', 'fotos')
    and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "devora troca os proprios arquivos" on storage.objects for update to authenticated
  using (bucket_id in ('livros', 'capas', 'fotos')
    and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id in ('livros', 'capas', 'fotos')
    and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "devora apaga os proprios arquivos" on storage.objects for delete to authenticated
  using (bucket_id in ('livros', 'capas', 'fotos')
    and (storage.foldername(name))[1] = (select auth.uid())::text);
