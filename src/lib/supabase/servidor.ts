import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { SUPABASE_CHAVE, SUPABASE_URL } from "@/lib/ambiente";
import type { Database } from "./tipos";

export async function criarCliente() {
  const loja = await cookies();
  return createServerClient<Database>(SUPABASE_URL, SUPABASE_CHAVE, {
    cookies: {
      getAll: () => loja.getAll(),
      setAll(lista) {
        try {
          lista.forEach(({ name, value, options }) => loja.set(name, value, options));
        } catch {
          // Componentes de servidor não gravam cookies; o proxy renova a sessão.
        }
      },
    },
  });
}

/** Conta de quem está logado, com o token conferido. Sem conta, vai para o login. */
export const exigirConta = cache(async () => {
  const supabase = await criarCliente();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");
  return { supabase, id: data.claims.sub, email: data.claims.email ?? "" };
});
