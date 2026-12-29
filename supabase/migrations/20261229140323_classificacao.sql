-- Pontos por livro (50), releitura (50), visita do dia (25) e publicação (5);
-- desempenho de cada publicação para quem publicou.

-- Ganhos de XP -----------------------------------------------------------------------
-- Uma linha por ganho. Só os gatilhos e private.contar_dia escrevem. `alvo` é o livro ou a
-- publicação, sem chave estrangeira de propósito: apagar o livro não tira o que a pessoa já leu.
create table public.ganhos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.membros (id) on delete cascade,
  tipo text not null check (tipo in ('livro', 'releitura', 'dia', 'post')),
  chave text not null, -- livro: título e autor; dia: a data; post: a publicação
  alvo uuid,
  pontos integer not null check (pontos > 0),
  created_at timestamptz not null default now()
);
create unique index ganhos_unico_idx on public.ganhos (user_id, tipo, chave) where tipo in ('dia', 'post');
create index ganhos_recentes_idx on public.ganhos (user_id, created_at desc);
alter table public.ganhos enable row level security;
revoke all on public.ganhos from anon, authenticated;
grant select on public.ganhos to authenticated;
create policy "ve os proprios ganhos" on public.ganhos for select to authenticated
  using ((select auth.uid()) = user_id);

create function private.somar_xp() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.membros set xp = xp + new.pontos where id = new.user_id;
  else
    update public.membros set xp = xp - old.pontos where id = old.user_id;
  end if;
  return null;
end;
$$;
revoke all on function private.somar_xp() from public, anon, authenticated;
create trigger somar_xp after insert or delete on public.ganhos for each row execute function private.somar_xp();

-- O que já valia 100 passa a valer 50.
drop trigger contar_xp on public.books;
drop function private.contar_xp();
update public.membros set xp = 0 where xp <> 0;
insert into public.ganhos (user_id, tipo, chave, alvo, pontos, created_at)
  select user_id, 'livro', chave, book_id, 50, created_at from public.devoracoes;
drop table public.devoracoes;

-- Livros --------------------------------------------------------------------------------
-- Ligado por "Ler de novo". Sem ele, sair de Devorado é correção, e os pontos daquela leitura saem.
alter table public.books add column relendo boolean not null default false;

create function private.contar_leitura() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  k text := private.simples(btrim(new.titulo) || '|' || btrim(new.autor));
  ultima timestamptz;
begin
  -- Um de cada vez: dois toques juntos não contam em dobro.
  perform 1 from public.membros where id = new.user_id for no key update;
  if new.status = 'devorado' then
    select max(created_at) into ultima from public.ganhos
      where user_id = new.user_id and tipo in ('livro', 'releitura') and (chave = k or alvo = new.id);
    if ultima is null or ultima < now() - interval '7 days' then
      insert into public.ganhos (user_id, tipo, chave, alvo, pontos)
      values (new.user_id, case when ultima is null and not old.relendo then 'livro' else 'releitura' end, k, new.id, 50);
    end if;
  elsif not new.relendo then
    delete from public.ganhos where id = (select g.id from public.ganhos g
      where g.user_id = new.user_id and g.alvo = new.id and g.tipo in ('livro', 'releitura') order by g.created_at desc limit 1);
  end if;
  return new;
end;
$$;
revoke all on function private.contar_leitura() from public, anon, authenticated;
-- Só quando o livro muda de situação: o que já entra como lido não dá pontos.
create trigger contar_leitura after update of status on public.books
  for each row when (old.status is distinct from new.status
    and (old.status = 'devorado' or new.status = 'devorado'))
  execute function private.contar_leitura();

-- Visita do dia -------------------------------------------------------------------------
create function private.contar_dia() returns integer
language plpgsql security definer set search_path = ''
as $$
declare ganhou integer;
begin
  insert into public.ganhos (user_id, tipo, chave, pontos)
    select m.id, 'dia', (now() at time zone 'America/Sao_Paulo')::date::text, 25 from public.membros m where m.id = auth.uid()
    on conflict (user_id, tipo, chave) where tipo in ('dia', 'post') do nothing
    returning pontos into ganhou;
  return coalesce(ganhou, 0);
end;
$$;
revoke all on function private.contar_dia() from public, anon;
grant execute on function private.contar_dia() to authenticated;

create function public.entrar_hoje() returns integer
language sql volatile security invoker set search_path = ''
as $$ select private.contar_dia() $$;
revoke all on function public.entrar_hoje() from public, anon;
grant execute on function public.entrar_hoje() to authenticated;

-- Publicações -----------------------------------------------------------------------------
-- Comentário não conta, até cinco por dia contam, e o que some da comunidade devolve os pontos.
create function private.contar_post() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare p public.posts := case when tg_op = 'DELETE' then old else new end;
begin
  if p.resposta_a is not null then return null; end if;
  if tg_op = 'DELETE' or p.privado then
    delete from public.ganhos where user_id = p.user_id and tipo = 'post' and chave = p.id::text;
    return null;
  end if;
  perform 1 from public.membros where id = p.user_id for no key update;
  if (select count(*) from public.ganhos where user_id = p.user_id and tipo = 'post'
      and created_at >= date_trunc('day', now(), 'America/Sao_Paulo')) < 5 then
    insert into public.ganhos (user_id, tipo, chave, alvo, pontos) values (p.user_id, 'post', p.id::text, p.id, 5)
    on conflict (user_id, tipo, chave) where tipo in ('dia', 'post') do nothing;
  end if;
  return null;
end;
$$;
revoke all on function private.contar_post() from public, anon, authenticated;
create trigger contar_post after insert or delete or update of privado on public.posts
  for each row execute function private.contar_post();

-- As publicações que já existem também contam, com o mesmo limite por dia.
insert into public.ganhos (user_id, tipo, chave, alvo, pontos, created_at)
  select user_id, 'post', id::text, id, 5, created_at from (
    select *, row_number() over (partition by user_id, date_trunc('day', created_at, 'America/Sao_Paulo') order by created_at) as n
    from public.posts where resposta_a is null and not privado) p
  where n <= 5;

-- Classificação: a lista sai de membros, que todo mundo da comunidade já vê.
create index membros_xp_idx on public.membros (xp desc, created_at);

-- Desempenho das publicações -----------------------------------------------------------------
-- Ninguém lê esta tabela direto: quem publicou só recebe os totais, nunca quem viu.
create table public.vistas (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.membros (id) on delete cascade,
  vezes integer not null default 0,
  aberturas integer not null default 0,
  primary key (post_id, user_id)
);
create index vistas_user_idx on public.vistas (user_id);
alter table public.vistas enable row level security;
revoke all on public.vistas from anon, authenticated;

create function private.marcar_vistas(publicacoes uuid[], abriu boolean) returns void
language sql volatile security definer set search_path = ''
as $$
  insert into public.vistas as v (post_id, user_id, vezes, aberturas)
    select p.id, auth.uid(), 1, abriu::integer from public.posts p
    where p.id = any (publicacoes[1:50]) and p.user_id <> auth.uid() and private.pode_ver(p.id)
  on conflict (post_id, user_id) do update set vezes = v.vezes + 1, aberturas = v.aberturas + excluded.aberturas
$$;
revoke all on function private.marcar_vistas(uuid[], boolean) from public, anon;
grant execute on function private.marcar_vistas(uuid[], boolean) to authenticated;

create function public.ver_publicacoes(p_posts uuid[], p_abriu boolean default false) returns void
language sql volatile security invoker set search_path = ''
as $$ select private.marcar_vistas(p_posts, p_abriu) $$;
revoke all on function public.ver_publicacoes(uuid[], boolean) from public, anon;
grant execute on function public.ver_publicacoes(uuid[], boolean) to authenticated;

create function private.somar_desempenho(publicacao uuid)
returns table (pessoas bigint, vezes bigint, aberturas bigint, curtidas bigint, comentarios bigint, mais_vista boolean)
language sql stable security definer set search_path = ''
as $$
  with minhas as (
    select p.id, (select count(*) from public.vistas v where v.post_id = p.id) as pessoas
    from public.posts p where p.user_id = auth.uid() and (p.resposta_a is null or p.id = publicacao)
  )
  select m.pessoas,
    (select coalesce(sum(v.vezes), 0) from public.vistas v where v.post_id = m.id),
    (select coalesce(sum(v.aberturas), 0) from public.vistas v where v.post_id = m.id),
    (select count(*) from public.curtidas c where c.post_id = m.id),
    (select count(*) from public.posts r where r.resposta_a = m.id),
    m.pessoas > 0 and exists (select 1 from minhas o where o.id <> m.id) and not exists (select 1 from minhas o where o.id <> m.id and o.pessoas >= m.pessoas)
  from minhas m where m.id = publicacao
$$;
revoke all on function private.somar_desempenho(uuid) from public, anon;
grant execute on function private.somar_desempenho(uuid) to authenticated;

create function public.desempenho(p_post uuid)
returns table (pessoas bigint, vezes bigint, aberturas bigint, curtidas bigint, comentarios bigint, mais_vista boolean)
language sql stable security invoker set search_path = ''
as $$ select * from private.somar_desempenho(p_post) $$;
revoke all on function public.desempenho(uuid) from public, anon;
grant execute on function public.desempenho(uuid) to authenticated;
