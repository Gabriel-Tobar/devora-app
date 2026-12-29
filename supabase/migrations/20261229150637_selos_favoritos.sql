-- Livros favoritos e total de devorados no perfil público, selos por ações e eventos,
-- e o selo de quem fundou a Devora.

-- Favoritos -----------------------------------------------------------------------------
-- A data guarda a ordem. Favoritar mostra só título, autor e capa; o resto do livro continua fechado.
alter table public.books add column favorito_em timestamptz;
create index books_favoritos_idx on public.books (user_id, favorito_em desc) where favorito_em is not null;
create index books_capa_favorita_idx on public.books (capa_path) where favorito_em is not null and capa_path is not null;

-- Contas ocultas e comunidade não se enxergam: a mesma regra de membros.
create function private.vejo(pessoa uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.membros m where m.id = pessoa and m.oculto = private.estou_oculto()) $$;
revoke all on function private.vejo(uuid) from public, anon;
grant execute on function private.vejo(uuid) to authenticated;

create function private.ler_favoritos(pessoa uuid)
returns table (titulo text, autor text, capa_modelo text, capa_path text)
language sql stable security definer set search_path = ''
as $$
  select b.titulo, b.autor, b.capa_modelo, b.capa_path from public.books b
  where b.user_id = pessoa and b.favorito_em is not null and b.apagado_em is null and private.vejo(pessoa)
  order by b.favorito_em desc limit 60
$$;
revoke all on function private.ler_favoritos(uuid) from public, anon;
grant execute on function private.ler_favoritos(uuid) to authenticated;
create function public.favoritos(p_pessoa uuid)
returns table (titulo text, autor text, capa_modelo text, capa_path text)
language sql stable security invoker set search_path = ''
as $$ select * from private.ler_favoritos(p_pessoa) $$;
revoke all on function public.favoritos(uuid) from public, anon;
grant execute on function public.favoritos(uuid) to authenticated;

-- O mesmo número que a pessoa vê em Hoje.
create function private.contar_devorados(pessoa uuid) returns bigint
language sql stable security definer set search_path = ''
as $$
  select count(*) from public.books b
  where b.user_id = pessoa and b.status = 'devorado' and b.apagado_em is null and private.vejo(pessoa)
$$;
revoke all on function private.contar_devorados(uuid) from public, anon;
grant execute on function private.contar_devorados(uuid) to authenticated;
create function public.devorados(p_pessoa uuid) returns bigint
language sql stable security invoker set search_path = ''
as $$ select private.contar_devorados(p_pessoa) $$;
revoke all on function public.devorados(uuid) from public, anon;
grant execute on function public.devorados(uuid) to authenticated;

create function private.capa_favorita(caminho text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.books b
    where b.capa_path = caminho and b.favorito_em is not null and b.apagado_em is null and private.vejo(b.user_id))
$$;
revoke all on function private.capa_favorita(text) from public, anon;
grant execute on function private.capa_favorita(text) to authenticated;
create policy "devora ve capas de favoritos" on storage.objects for select to authenticated
  using (bucket_id = 'capas' and private.capa_favorita(name));

-- Quem fundou -----------------------------------------------------------------------------
-- Só muda pelo painel do Supabase. Toma o lugar de `verificado`, que não era usado.
alter table public.membros add column fundador boolean not null default false;

create or replace function private.copiar_perfil() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.membros (id, nome, bio, foto_path, created_at, arroba)
    values (new.id, new.nome, new.bio, new.foto_path, new.created_at, private.novo_arroba(new.nome))
    on conflict (id) do nothing;
    return new;
  end if;
  -- O @ não muda com o nome, para as marcações antigas continuarem certas. Só quem não tinha nome ganha outro.
  update public.membros set nome = new.nome, bio = new.bio, foto_path = new.foto_path,
    arroba = case when btrim(old.nome) = '' and btrim(new.nome) <> '' then private.novo_arroba(new.nome) else arroba end
    where id = new.id;
  return new;
end;
$$;
drop trigger copiar_perfil on public.profiles;
create trigger copiar_perfil after insert or update of nome, bio, foto_path on public.profiles
  for each row execute function private.copiar_perfil();

drop function public.feed(uuid, uuid, uuid, timestamptz, integer, text, boolean);
alter table public.membros drop column verificado;
create function public.feed(
  p_autor uuid default null, p_post uuid default null, p_respostas_de uuid default null,
  p_antes timestamptz default null, p_limite integer default 20,
  p_busca text default null, p_para_mim boolean default false)
returns table (
  id uuid, user_id uuid, resposta_a uuid, texto text, trecho text, livro_titulo text, livro_autor text,
  livro_capa_modelo text, livro_capa_path text, created_at timestamptz,
  nome text, foto_path text, fundador boolean, curtidas bigint, respostas bigint, curti boolean,
  imagem_path text, link text, privado boolean, editado_em timestamptz, xp integer, arroba text)
language sql stable security invoker set search_path = ''
as $$
  select p.id, p.user_id, p.resposta_a, p.texto, p.trecho, p.livro_titulo, p.livro_autor,
    p.livro_capa_modelo, p.livro_capa_path, p.created_at, m.nome, m.foto_path, m.fundador,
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

-- Eventos ---------------------------------------------------------------------------------
-- Para criar um evento novo, basta uma linha aqui, pelo painel do Supabase. As datas são de São Paulo e o último dia conta.
create table public.eventos (
  id text primary key check (id ~ '^[a-z0-9-]{3,40}$'),
  nome text not null check (char_length(nome) between 1 and 40),
  como text not null check (char_length(como) between 1 and 160),
  acao text not null check (acao in ('ler', 'devorar', 'publicar')),
  meta integer not null default 1 check (meta > 0),
  de date not null,
  ate date not null check (ate >= de),
  icone text not null default 'estrela'
);
create index eventos_ate_idx on public.eventos (ate);
alter table public.eventos enable row level security;
revoke all on public.eventos from anon, authenticated;
grant select on public.eventos to authenticated;
create policy "ve os eventos" on public.eventos for select to authenticated using (true);

insert into public.eventos (id, nome, como, acao, meta, de, ate, icone) values
  ('virada-2027', 'Virada de Página', 'Vire uma página no leitor da Devora durante a virada do ano.', 'ler', 1, '2026-12-31', '2027-01-02', 'brilho'),
  ('leitor-2027', 'Dia do Leitor', 'Conte na comunidade o que você está lendo.', 'publicar', 1, '2027-01-07', '2027-01-07', 'oculos'),
  ('verao-2027', 'Maratona de Verão', 'Devore dois livros até o fim de janeiro.', 'devorar', 2, '2027-01-10', '2027-01-31', 'sol'),
  ('semana-do-livro-2027', 'Semana do Livro', 'Devore um livro na semana do Dia Mundial do Livro.', 'devorar', 1, '2027-04-19', '2027-04-25', 'estante');

-- Selos ------------------------------------------------------------------------------------
-- Uma linha por selo ganho. Só os gatilhos escrevem. `visto` diz se a pessoa já recebeu o aviso.
create table public.selos (
  user_id uuid not null references public.membros (id) on delete cascade,
  selo text not null, -- ação (src/lib/selos.ts) ou o id de um evento
  visto boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, selo)
);
alter table public.selos enable row level security;
revoke all on public.selos from anon, authenticated;
grant select on public.selos to authenticated;
grant update (visto) on public.selos to authenticated;
create policy "ve os selos da comunidade" on public.selos for select to authenticated
  using (exists (select 1 from public.membros m where m.id = selos.user_id));
create policy "marca o proprio aviso" on public.selos for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create function private.hoje() returns date
language sql stable set search_path = ''
as $$ select (now() at time zone 'America/Sao_Paulo')::date $$;
revoke all on function private.hoje() from public, anon, authenticated;

-- Todas as regras em um lugar só: quanto a pessoa já fez e quanto cada selo pede.
-- Os selos de leitura no leitor (coruja e eventos 'ler') vêm de private.selos_de_leitura.
create function private.medir_selos(quem uuid) returns table (selo text, feito integer, meta integer)
language sql stable security definer set search_path = ''
as $$
  with g as materialized (
    select tipo, chave, alvo, (created_at at time zone 'America/Sao_Paulo')::date as dia from public.ganhos where user_id = quem
  ), dias as (
    select chave::date as d, row_number() over (order by chave::date desc) as n from g where tipo = 'dia'
  )
  select 'primeira-mordida', count(*)::integer, 1 from g where tipo in ('livro', 'releitura')
  union all select 'boca-cheia', count(*)::integer, 5 from g where tipo in ('livro', 'releitura')
  union all select 'bis', count(*)::integer, 1 from g where tipo = 'releitura'
  union all select 'cardapio-variado', count(distinct private.simples(btrim(b.genero)))::integer, 3
    from g join public.books b on b.id = g.alvo and b.user_id = quem where g.tipo in ('livro', 'releitura') and btrim(b.genero) <> ''
  -- Dias seguidos até hoje; quem ainda não abriu hoje não perde a conta de ontem.
  union all select 'fome-de-todo-dia', count(*)::integer, 7 from dias
    where d + n::integer = (select max(d) + 1 from dias) and (select max(d) from dias) >= private.hoje() - 1
  union all select 'caneta-solta', count(*)::integer, 25 from public.highlights where user_id = quem
  union all select 'lingua-solta', count(*)::integer, 10 from g where tipo = 'post'
  union all select 'caiu-no-gosto', coalesce(max(t.n), 0)::integer, 5 from (
    select count(*) as n from public.posts p join public.curtidas c on c.post_id = p.id and c.user_id <> quem
    where p.user_id = quem and not p.privado group by p.id) t
  union all select 'mesa-posta', count(*)::integer, 1 from public.profiles where id = quem and verificado_em is not null
  union all select e.id, (select count(*) from g where g.dia between e.de and e.ate
      and g.tipo = any (case e.acao when 'publicar' then array['post'] else array['livro', 'releitura'] end))::integer, e.meta
    from public.eventos e where e.acao <> 'ler' and e.de <= private.hoje()
$$;
revoke all on function private.medir_selos(uuid) from public, anon, authenticated;

create function private.dar_selos(quem uuid) returns void
language sql volatile security definer set search_path = ''
as $$
  insert into public.selos (user_id, selo)
    select m.id, s.selo from public.membros m, private.medir_selos(m.id) s where m.id = quem and s.feito >= s.meta
  on conflict do nothing
$$;
revoke all on function private.dar_selos(uuid) from public, anon, authenticated;

create function private.selos_por_ganho() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform private.dar_selos(new.user_id);
  elsif old.created_at > now() - interval '1 day' then
    -- Correção logo depois ("Já terminei" sem querer, publicação apagada): sai o que só aquilo tinha dado.
    -- Passado um dia, selo ganho não sai mais.
    delete from public.selos s using private.medir_selos(old.user_id) m
      where s.user_id = old.user_id and s.selo = m.selo and s.created_at >= old.created_at and m.feito < m.meta;
  end if;
  return null;
end;
$$;
revoke all on function private.selos_por_ganho() from public, anon, authenticated;
create trigger selos_por_ganho after insert or delete on public.ganhos for each row execute function private.selos_por_ganho();

create function private.selos_por_acao() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_table_name = 'curtidas' then
    perform private.dar_selos(p.user_id) from public.posts p where p.id = new.post_id and p.user_id <> new.user_id;
  elsif tg_table_name = 'profiles' then
    perform private.dar_selos(new.id);
  else
    perform private.dar_selos(new.user_id);
  end if;
  return null;
end;
$$;
revoke all on function private.selos_por_acao() from public, anon, authenticated;
create trigger selos_por_grifo after insert on public.highlights for each row execute function private.selos_por_acao();
create trigger selos_por_curtida after insert on public.curtidas for each row execute function private.selos_por_acao();
create trigger selos_por_passos after update of verificado_em on public.profiles
  for each row when (new.verificado_em is not null and old.verificado_em is null) execute function private.selos_por_acao();

-- Virar página no leitor: Coruja (da meia-noite às cinco) e os eventos de leitura em andamento.
create function private.selos_de_leitura() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.selos (user_id, selo)
    select new.user_id, 'coruja' where extract(hour from now() at time zone 'America/Sao_Paulo') < 5
    union all select new.user_id, e.id from public.eventos e where e.acao = 'ler' and private.hoje() between e.de and e.ate
  on conflict do nothing;
  return null;
end;
$$;
revoke all on function private.selos_de_leitura() from public, anon, authenticated;
-- A primeira abertura do livro e o recomeço não contam: só sair de uma posição para outra.
create trigger selos_de_leitura after update of posicao on public.books
  for each row when (old.posicao is not null and new.posicao is not null and old.posicao <> new.posicao)
  execute function private.selos_de_leitura();

-- Para a pessoa ver quanto falta em cada um.
create function private.andamento() returns table (selo text, feito integer, meta integer)
language sql stable security definer set search_path = ''
as $$ select selo, least(feito, meta), meta from private.medir_selos(auth.uid()) $$;
revoke all on function private.andamento() from public, anon;
grant execute on function private.andamento() to authenticated;
create function public.andamento_dos_selos() returns table (selo text, feito integer, meta integer)
language sql stable security invoker set search_path = ''
as $$ select * from private.andamento() $$;
revoke all on function public.andamento_dos_selos() from public, anon;
grant execute on function public.andamento_dos_selos() to authenticated;

-- Quem já fez, já ganha.
do $$
declare m record;
begin
  for m in select id from public.membros loop perform private.dar_selos(m.id); end loop;
end $$;
