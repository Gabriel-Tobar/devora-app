import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_CHAVE, SUPABASE_URL } from "@/lib/ambiente";

const SEM_LOGIN = ["/login", "/criar-conta", "/esqueci-senha", "/auth/confirm", "/termos"];
if (process.env.NODE_ENV !== "production") SEM_LOGIN.push("/componentes");

export async function proxy(request: NextRequest) {
  let resposta = NextResponse.next({ request });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_CHAVE, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(lista, cabecalhos) {
        lista.forEach(({ name, value }) => request.cookies.set(name, value));
        resposta = NextResponse.next({ request });
        lista.forEach(({ name, value, options }) => resposta.cookies.set(name, value, options));
        Object.entries(cabecalhos).forEach(([nome, valor]) => resposta.headers.set(nome, valor));
      },
    },
  });

  // Nada entre criar o cliente e getClaims: é ele que renova a sessão.
  const { data } = await supabase.auth.getClaims();
  const logado = Boolean(data?.claims);
  const caminho = request.nextUrl.pathname;

  let destino: string | null = null;
  if (!logado && !SEM_LOGIN.includes(caminho)) destino = "/login";
  if (logado && (caminho === "/login" || caminho === "/criar-conta")) destino = "/";
  if (!destino) return resposta;

  // O redirecionamento precisa levar os cookies renovados.
  const url = request.nextUrl.clone();
  url.pathname = destino;
  url.search = "";
  const redirecionar = NextResponse.redirect(url);
  resposta.cookies.getAll().forEach((c) => redirecionar.cookies.set(c));
  for (const nome of ["cache-control", "expires", "pragma"]) {
    const valor = resposta.headers.get(nome);
    if (valor) redirecionar.headers.set(nome, valor);
  }
  return redirecionar;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|massa\\.js|sw\\.js|sem-internet\\.html|.*\\.(?:svg|png|jpg|jpeg|webp|ico|webmanifest)$).*)"],
};
