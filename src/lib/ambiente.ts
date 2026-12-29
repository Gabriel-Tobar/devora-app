// Acesso literal a process.env: o Next só embute no navegador nomes escritos por extenso.
function exigir(valor: string | undefined, nome: string) {
  if (!valor) throw new Error(`Falta a variável ${nome}. Veja o arquivo .env.example.`);
  return valor;
}

export const SUPABASE_URL = exigir(process.env.NEXT_PUBLIC_SUPABASE_URL, "NEXT_PUBLIC_SUPABASE_URL");
export const SUPABASE_CHAVE = exigir(
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
