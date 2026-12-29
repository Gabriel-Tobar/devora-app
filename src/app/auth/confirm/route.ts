import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { caminhoInterno } from "@/lib/acesso";
import { criarCliente } from "@/lib/supabase/servidor";

// Aceita os dois formatos de link: `code` (modelo padrão do Supabase) e
// `token_hash` (modelo próprio, possível quando houver SMTP configurado).
export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams;
  const codigo = p.get("code");
  const token = p.get("token_hash");
  const supabase = await criarCliente();

  let ok = false;
  if (codigo) ok = !(await supabase.auth.exchangeCodeForSession(codigo)).error;
  else if (token && p.get("type") === "recovery")
    ok = !(await supabase.auth.verifyOtp({ type: "recovery", token_hash: token })).error;

  redirect(ok ? caminhoInterno(p.get("next")) : "/login?link=invalido");
}
