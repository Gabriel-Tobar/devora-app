import { listarPessoas } from "@/lib/comunidade/dados";
import { nomePublico } from "@/lib/comunidade/regras";
import { buscarPerfil, listarLivros } from "@/lib/livros/dados";
import { DadosDaComunidade } from "./Contexto";

export default async function LayoutComunidade({ children }: { children: React.ReactNode }) {
  const [perfil, livros, pessoas] = await Promise.all([buscarPerfil(), listarLivros(), listarPessoas()]);
  return (
    <DadosDaComunidade eu={{ id: perfil.id, nome: nomePublico(perfil.nome), foto: perfil.foto }} livros={livros.map(({ id, titulo }) => ({ id, titulo }))}
      pessoas={pessoas.filter((p) => !p.eu).map(({ id, nome, arroba, foto }) => ({ id, nome, arroba, foto }))}>
      {children}
    </DadosDaComunidade>
  );
}
