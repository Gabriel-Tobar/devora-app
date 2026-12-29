-- Comunidade: perfis visíveis para quem tem conta, publicações, respostas e curtidas.
-- profiles continua privada (preferências, pastas). O que os outros podem ver
-- (nome, bio, foto e selo) é copiado por gatilho para membros.

alter table public.profiles add column bio text not null default '' check (char_length(bio) <= 280);
grant update (bio) on public.profiles to authenticated;

create table public.membros (
  id uuid primary key references public.profiles (id) on delete cascade,
  nome text not null default '',
  bio text not null default '',
  foto_path text,
  verificado boolean not null default false,
  -- Contas ocultas só enxergam outras ocultas: serve para as contas de teste e para
  -- tirar alguém da comunidade. Só dá para mudar pelo painel do Supabase.
  oculto boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.membros (id) on delete cascade,
  resposta_a uuid references public.posts (id) on delete cascade,
  texto text not null default '' check (char_length(texto) <= 500),
  trecho text check (char_length(btrim(trecho)) between 1 and 600),
  -- Cópia do livro no momento da publicação: a estante continua privada.
  livro_titulo text check (char_length(livro_titulo) between 1 and 300),
  livro_autor text check (char_length(livro_autor) <= 300),
  livro_capa_modelo text check (livro_capa_modelo in ('laranja', 'preto', 'branco')),
  livro_capa_path text,
  created_at timestamptz not null default now(),
  check (btrim(texto) <> '' or trecho is not null),
  check (livro_capa_path is null or split_part(livro_capa_path, '/', 1) = user_id::text)
);

create table public.curtidas (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.membros (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create index posts_feed_idx on public.posts (created_at desc) where resposta_a is null;
create index posts_user_idx on public.posts (user_id, created_at desc);
create index posts_resposta_idx on public.posts (resposta_a, created_at);
create index posts_capa_idx on public.posts (livro_capa_path) where livro_capa_path is not null;
create index curtidas_user_idx on public.curtidas (user_id);
create index membros_foto_idx on public.membros (foto_path) where foto_path is not null;

-- Cópia do perfil ---------------------------------------------------------------

create function private.copiar_perfil() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.membros (id, nome, bio, foto_path, verificado, created_at)
  values (new.id, new.nome, new.bio, new.foto_path, new.verificado_em is not null, new.created_at)
  on conflict (id) do update set nome = excluded.nome, bio = excluded.bio,
    foto_path = excluded.foto_path, verificado = excluded.verificado;
  return new;
end;
$$;
revoke all on function private.copiar_perfil() from public, anon, authenticated;

create trigger copiar_perfil after insert or update of nome, bio, foto_path, verificado_em on public.profiles
  for each row execute function private.copiar_perfil();

insert into public.membros (id, nome, bio, foto_path, verificado, created_at)
  select id, nome, bio, foto_path, verificado_em is not null, created_at from public.profiles;

-- RLS -----------------------------------------------------------------------------

alter table public.membros enable row level security;
alter table public.posts enable row level security;
alter table public.curtidas enable row level security;
revoke all on public.membros, public.posts, public.curtidas from anon, authenticated;

grant select on public.membros, public.posts, public.curtidas to authenticated;
-- Dono e data vêm sempre do banco. Não existe editar: só publicar e apagar.
grant insert (resposta_a, texto, trecho, livro_titulo, livro_autor, livro_capa_modelo, livro_capa_path) on public.posts to authenticated;
grant insert (post_id) on public.curtidas to authenticated;
grant delete on public.posts, public.curtidas to authenticated;

-- security definer: lê a própria linha de membros sem entrar em laço com a regra de membros.
create function private.estou_oculto() returns boolean
language sql stable security definer set search_path = ''
as $$ select coalesce((select oculto from public.membros where id = auth.uid()), true) $$;
revoke all on function private.estou_oculto() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.estou_oculto() to authenticated;

create policy "ve a comunidade" on public.membros for select to authenticated
  using (oculto = (select private.estou_oculto()));

-- As regras abaixo passam pela regra de membros.
create policy "ve as publicacoes" on public.posts for select to authenticated
  using (exists (select 1 from public.membros m where m.id = posts.user_id));
create policy "publica em seu nome" on public.posts for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "apaga o que publicou" on public.posts for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "ve as curtidas" on public.curtidas for select to authenticated
  using (exists (select 1 from public.membros m where m.id = curtidas.user_id));
create policy "curte em seu nome" on public.curtidas for insert to authenticated
  with check ((select auth.uid()) = user_id and exists (select 1 from public.posts p where p.id = curtidas.post_id));
create policy "tira a propria curtida" on public.curtidas for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Freio contra spam: 20 publicações ou respostas em 10 minutos.
create function private.frear_posts() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if (select count(*) from public.posts where user_id = new.user_id and created_at > now() - interval '10 minutes') >= 20 then
    raise exception 'muitas publicacoes' using errcode = 'P0429';
  end if;
  return new;
end;
$$;
revoke all on function private.frear_posts() from public, anon, authenticated;
create trigger frear_posts before insert on public.posts for each row execute function private.frear_posts();

-- Imagens: só a foto atual do perfil e a capa que a pessoa publicou. O resto continua privado.
create policy "devora ve fotos da comunidade" on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and exists (select 1 from public.membros m where m.foto_path = objects.name));
create policy "devora ve capas publicadas" on storage.objects for select to authenticated
  using (bucket_id = 'capas' and exists (select 1 from public.posts p where p.livro_capa_path = objects.name));

-- Leitura do feed em uma ida só. Sem security definer: vale a RLS de quem chama.
create function public.feed(
  p_autor uuid default null, p_post uuid default null, p_respostas_de uuid default null,
  p_antes timestamptz default null, p_limite integer default 20)
returns table (
  id uuid, user_id uuid, resposta_a uuid, texto text, trecho text, livro_titulo text, livro_autor text,
  livro_capa_modelo text, livro_capa_path text, created_at timestamptz,
  nome text, foto_path text, verificado boolean, curtidas bigint, respostas bigint, curti boolean)
language sql stable security invoker set search_path = ''
as $$
  select p.id, p.user_id, p.resposta_a, p.texto, p.trecho, p.livro_titulo, p.livro_autor,
    p.livro_capa_modelo, p.livro_capa_path, p.created_at, m.nome, m.foto_path, m.verificado,
    (select count(*) from public.curtidas c where c.post_id = p.id),
    (select count(*) from public.posts r where r.resposta_a = p.id),
    exists (select 1 from public.curtidas c where c.post_id = p.id and c.user_id = (select auth.uid()))
  from public.posts p join public.membros m on m.id = p.user_id
  where case
      when p_post is not null then p.id = p_post
      when p_respostas_de is not null then p.resposta_a = p_respostas_de
      else p.resposta_a is null and (p_autor is null or p.user_id = p_autor)
    end
    and (p_antes is null or p.created_at < p_antes)
  order by case when p_respostas_de is not null then p.created_at end asc, p.created_at desc
  limit least(greatest(p_limite, 1), 200)
$$;
revoke all on function public.feed(uuid, uuid, uuid, timestamptz, integer) from public, anon;
grant execute on function public.feed(uuid, uuid, uuid, timestamptz, integer) to authenticated;
