import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { lerPreferencias } from "@/lib/leitor";
import { buscarLivro, buscarPerfil } from "@/lib/livros/dados";
import { abreNoLeitor, ehUuid } from "@/lib/livros/regras";
import { exigirConta } from "@/lib/supabase/servidor";
import { Leitor } from "./Leitor";

export const metadata: Metadata = { title: "Leitura" };

export default async function PaginaLer({ params }: PageProps<"/livro/[id]/ler">) {
  const { id } = await params;
  if (!ehUuid(id)) notFound();
  const { supabase } = await exigirConta();
  const [livro, perfil, grifos] = await Promise.all([buscarLivro(id), buscarPerfil(),
    supabase.from("highlights").select("id, cor, posicao").eq("book_id", id)]);
  if (!livro) notFound();
  if (!livro.arquivo_path || !abreNoLeitor(livro.formato)) redirect(`/livro/${id}`);
  const { data } = await supabase.storage.from("livros").createSignedUrl(livro.arquivo_path, 10 * 60);
  return (
    <Leitor id={id} titulo={livro.titulo} formato={livro.formato} paginas={livro.paginas ?? 100} posicao={livro.posicao}
      url={data?.signedUrl ?? null} preferencias={lerPreferencias(perfil.preferencias)} grifos={grifos.data ?? []} />
  );
}
