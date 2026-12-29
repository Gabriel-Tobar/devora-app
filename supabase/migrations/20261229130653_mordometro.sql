-- Mordômetro (XP e elos), publicações editáveis e privadas, @ nas pessoas,
-- busca na comunidade e livro apagado que ainda dá para trazer de volta.

-- Livro apagado fica marcado por um tempo, para dar para desfazer. O app apaga de vez depois.
alter table public.books add column apagado_em timestamptz;

-- Texto sem acento e em minúsculas, para buscar e para montar o @.
create function private.simples(t text) returns text
language sql immutable set search_path = ''
as $$ select translate(lower(coalesce(t, '')), 'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn') $$;
revoke all on function private.simples(text) from public, anon;
grant execute on function private.simples(text) to authenticated;

-- XP --------------------------------------------------------------------------------
-- Uma linha por livro terminado. Só o gatilho escreve. Sem chave estrangeira para books
-- de propósito: apagar o livro da estante não tira o que a pessoa já leu.
create table public.devoracoes (
  user_id uuid not null references public.membros (id) on delete cascade,
  book_id uuid not null,
  chave text not null,
  pontos integer not null default 100 check (pontos > 0),
  created_at timestamptz not null default now(),
  primary key (user_id, book_id),
  unique (user_id, chave) -- o mesmo título e autor conta uma vez
);
alter table public.devoracoes enable row level security;
revoke all on public.devoracoes from anon, authenticated;
grant select on public.devoracoes to authenticated;
create policy "ve o proprio xp" on public.devoracoes for select to authenticated
  using ((select auth.uid()) = user_id);

alter table public.membros add column xp integer not null default 0;

create function private.contar_xp() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.status = 'devorado' then
    insert into public.devoracoes (user_id, book_id, chave)
    values (new.user_id, new.id, private.simples(btrim(new.titulo) || '|' || btrim(new.autor)))
    on conflict do nothing;
  else
    delete from public.devoracoes where user_id = new.user_id and book_id = new.id;
  end if;
  update public.membros set xp = (select coalesce(sum(pontos), 0) from public.devoracoes where user_id = new.user_id)
    where id = new.user_id;
  return new;
end;
$$;
revoke all on function private.contar_xp() from public, anon, authenticated;
-- Só quando o livro muda de situação: o que já entra como lido não dá pontos.
create trigger contar_xp after update of status on public.books
  for each row when (old.status is distinct from new.status
    and (old.status = 'devorado' or new.status = 'devorado'))
  execute function private.contar_xp();

-- @ das pessoas ---------------------------------------------------------------------
alter table public.membros add column arroba text unique check (arroba ~ '^[a-z0-9]{2,24}$');

create function private.novo_arroba(nome text) returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare
  base text := left(regexp_replace(private.simples(nome), '[^a-z0-9]', '', 'g'), 20);
  tentativa text;
  n integer := 1;
begin
  if char_length(base) < 2 then base := 'leitor'; end if;
  perform pg_advisory_xact_lock(hashtext('devora.arroba')); -- duas contas ao mesmo tempo não pegam o mesmo
  tentativa := base;
  while exists (select 1 from public.membros m where m.arroba = tentativa) loop
    n := n + 1;
    tentativa := base || n;
  end loop;
  return tentativa;
end;
$$;
revoke all on function private.novo_arroba(text) from public, anon, authenticated;

create or replace function private.copiar_perfil() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.membros (id, nome, bio, foto_path, verificado, created_at, arroba)
    values (new.id, new.nome, new.bio, new.foto_path, new.verificado_em is not null, new.created_at, private.novo_arroba(new.nome))
    on conflict (id) do nothing;
    return new;
  end if;
  -- O @ não muda com o nome, para as marcações antigas continuarem certas. Só quem não tinha nome ganha outro.
  update public.membros set nome = new.nome, bio = new.bio, foto_path = new.foto_path, verificado = new.verificado_em is not null,
    arroba = case when btrim(old.nome) = '' and btrim(new.nome) <> '' then private.novo_arroba(new.nome) else arroba end
    where id = new.id;
  return new;
end;
$$;

do $$
declare m record;
begin
  for m in select id, nome from public.membros order by oculto, created_at loop
    update public.membros set arroba = private.novo_arroba(m.nome) where id = m.id;
  end loop;
end $$;
alter table public.membros alter column arroba set not null;

-- Publicações -----------------------------------------------------------------------
alter table public.posts
  add column imagem_path text check (split_part(imagem_path, '/', 1) = user_id::text),
  add column link text check (link ~ '^https?://' and char_length(link) <= 500),
  add column privado boolean not null default false,
  add column editado_em timestamptz,
  drop constraint posts_check,
  add constraint posts_tem_conteudo check (btrim(texto) <> '' or trecho is not null or imagem_path is not null or link is not null);
create index posts_imagem_idx on public.posts (imagem_path) where imagem_path is not null;

grant insert (imagem_path, link, privado) on public.posts to authenticated;
grant update (texto, livro_titulo, livro_autor, livro_capa_modelo, livro_capa_path, imagem_path, link, privado) on public.posts to authenticated;

create function private.marcar_edicao() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if (new.texto, new.livro_titulo, new.imagem_path, new.link) is distinct from (old.texto, old.livro_titulo, old.imagem_path, old.link) then
    new.editado_em := now();
  end if;
  return new;
end;
$$;
revoke all on function private.marcar_edicao() from public, anon, authenticated;
create trigger marcar_edicao before update on public.posts for each row execute function private.marcar_edicao();

-- Resposta só aparece se a pessoa pode ver tudo acima dela. security definer para não entrar em laço com a regra de posts.
create function private.pode_ver(publicacao uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  with recursive acima as (
    select id, user_id, resposta_a, privado from public.posts where id = publicacao
    union
    select p.id, p.user_id, p.resposta_a, p.privado from public.posts p join acima a on p.id = a.resposta_a
  )
  select exists (select 1 from acima) and not exists (
    select 1 from acima a join public.membros m on m.id = a.user_id
    where (a.privado and a.user_id is distinct from auth.uid()) or m.oculto is distinct from private.estou_oculto())
$$;
revoke all on function private.pode_ver(uuid) from public, anon;
grant execute on function private.pode_ver(uuid) to authenticated;

drop policy "ve as publicacoes" on public.posts;
create policy "ve as publicacoes" on public.posts for select to authenticated
  using ((select auth.uid()) = user_id
    or (not privado and exists (select 1 from public.membros m where m.id = posts.user_id)
      and (resposta_a is null or private.pode_ver(resposta_a))));
drop policy "publica em seu nome" on public.posts;
create policy "publica em seu nome" on public.posts for insert to authenticated
  with check ((select auth.uid()) = user_id and (resposta_a is null or private.pode_ver(resposta_a)));
create policy "edita o que publicou" on public.posts for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Curtida de publicação que a pessoa não pode ver também não aparece.
drop policy "ve as curtidas" on public.curtidas;
create policy "ve as curtidas" on public.curtidas for select to authenticated
  using (exists (select 1 from public.membros m where m.id = curtidas.user_id)
    and exists (select 1 from public.posts p where p.id = curtidas.post_id));

-- Imagens das publicações: balde fechado. Só abre para quem pode ver a publicação.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('publicacoes', 'publicacoes', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']);
create policy "devora ve imagens das publicacoes" on storage.objects for select to authenticated
  using (bucket_id = 'publicacoes' and ((storage.foldername(name))[1] = (select auth.uid())::text
    or exists (select 1 from public.posts p where p.imagem_path = objects.name)));
create policy "devora envia imagens das publicacoes" on storage.objects for insert to authenticated
  with check (bucket_id = 'publicacoes' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "devora apaga imagens das publicacoes" on storage.objects for delete to authenticated
  using (bucket_id = 'publicacoes' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Feed com busca, elo, imagem, link e o que é para a pessoa (marcações e respostas).
drop function public.feed(uuid, uuid, uuid, timestamptz, integer);
create function public.feed(
  p_autor uuid default null, p_post uuid default null, p_respostas_de uuid default null,
  p_antes timestamptz default null, p_limite integer default 20,
  p_busca text default null, p_para_mim boolean default false)
returns table (
  id uuid, user_id uuid, resposta_a uuid, texto text, trecho text, livro_titulo text, livro_autor text,
  livro_capa_modelo text, livro_capa_path text, created_at timestamptz,
  nome text, foto_path text, verificado boolean, curtidas bigint, respostas bigint, curti boolean,
  imagem_path text, link text, privado boolean, editado_em timestamptz, xp integer, arroba text)
language sql stable security invoker set search_path = ''
as $$
  select p.id, p.user_id, p.resposta_a, p.texto, p.trecho, p.livro_titulo, p.livro_autor,
    p.livro_capa_modelo, p.livro_capa_path, p.created_at, m.nome, m.foto_path, m.verificado,
    (select count(*) from public.curtidas c where c.post_id = p.id),
    (select count(*) from public.posts r where r.resposta_a = p.id),
    exists (select 1 from public.curtidas c where c.post_id = p.id and c.user_id = (select auth.uid())),
    p.imagem_path, p.link, p.privado, p.editado_em, m.xp, m.arroba
  from public.posts p join public.membros m on m.id = p.user_id
  where case
      when p_post is not null then p.id = p_post
      when p_respostas_de is not null then p.resposta_a = p_respostas_de
      when p_para_mim then p.user_id <> (select auth.uid()) and (
        p.texto ~* ('@' || (select e.arroba from public.membros e where e.id = (select auth.uid())) || '(?![a-z0-9])')
        or exists (select 1 from public.posts o where o.id = p.resposta_a and o.user_id = (select auth.uid())))
      else p.resposta_a is null and (p_autor is null or p.user_id = p_autor)
    end
    and (p_antes is null or p.created_at < p_antes)
    and (p_busca is null or position(private.simples(btrim(p_busca)) in
      private.simples(concat_ws(' ', p.texto, p.trecho, p.livro_titulo, p.livro_autor, m.nome, '@' || m.arroba))) > 0)
  order by case when p_respostas_de is not null then p.created_at end asc, p.created_at desc
  limit least(greatest(p_limite, 1), 200)
$$;
revoke all on function public.feed(uuid, uuid, uuid, timestamptz, integer, text, boolean) from public, anon;
grant execute on function public.feed(uuid, uuid, uuid, timestamptz, integer, text, boolean) to authenticated;
