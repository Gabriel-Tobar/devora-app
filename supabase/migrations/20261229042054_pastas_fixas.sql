-- "Todos os livros" e "Quero ler" são filtros, não linhas em folders.
-- Aqui fica o que a pessoa mudou nelas: {"todos": {"nome": "...", "oculta": true}}.
alter table public.profiles add column pastas_fixas jsonb not null default '{}'::jsonb
  check (jsonb_typeof(pastas_fixas) = 'object' and pg_column_size(pastas_fixas) < 2000);
grant update (pastas_fixas) on public.profiles to authenticated;
