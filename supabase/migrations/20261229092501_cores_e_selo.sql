-- Mais cores de grifo e o selo de perfil verificado (primeiros passos completos).
alter table public.highlights drop constraint highlights_cor_check;
alter table public.highlights add constraint highlights_cor_check
  check (cor in ('#FF9A6E', '#FFD9C7', '#D2CEC7', '#FFE066', '#A8E6A1', '#9FD3FF', '#FFB3D1'));

alter table public.profiles add column verificado_em timestamptz;
grant update (verificado_em) on public.profiles to authenticated;
