"use client";

import { useState } from "react";
import { EntradaArquivo } from "@/componentes/EntradaArquivo";
import { ErroDeArquivo, lerArquivo, type DadosDoArquivo } from "@/lib/livros/arquivo";
import type { Pasta } from "@/lib/supabase/tipos";
import type { Gratis } from "@/lib/dicas/onde";
import { FormLivro, type Inicial } from "../FormLivro";
import { OndeAchar } from "./OndeAchar";

const ACEITA = ".epub,.pdf,.mobi,.azw3,.fb2,.cbz,.txt";
const PASSOS: [string, [string, string][]][] = [
  ["No celular ou tablet", [
    ["Tenha o livro salvo no aparelho.", "Ele costuma ficar em Downloads. No iPhone e no iPad, abra o app Arquivos."],
    ["Toque em Escolher arquivo.", "As pastas do aparelho vão abrir."],
    ["Ache o livro e toque nele.", "Se não aparecer, pesquise pelo nome."],
    ["Confira e salve.", "O livro entra na estante."]]],
  ["No computador", [
    ["Deixe o livro em uma pasta fácil de achar.", "Downloads ou Documentos, por exemplo."],
    ["Clique em Escolher arquivo.", "Ou arraste o livro para a área laranja."],
    ["Selecione o livro e clique em Abrir.", "Espere o carregamento terminar."],
    ["Confira e salve.", "Ele aparece também no seu celular, na mesma conta."]]],
];

type Props = {
  pastas: Pick<Pasta, "id" | "nome">[]; pastaInicial?: string; etiquetas: string[]; gratis: Gratis[];
  /** Livro que já existe sem arquivo: completa o mesmo registro. */
  livro?: { id: string; capaUrl: string | null; dados: Inicial };
};

export function Adicionar({ pastas, pastaInicial, livro, etiquetas, gratis }: Props) {
  const [lido, setLido] = useState<{ arquivo: File; dados: DadosDoArquivo } | null>(null);
  const [lendo, setLendo] = useState(false);
  const [erro, setErro] = useState<string>();
  const [sobre, setSobre] = useState(false);

  async function escolher(arquivo: File | undefined) {
    setSobre(false);
    if (!arquivo || lendo) return;
    setLendo(true);
    setErro(undefined);
    try {
      setLido({ arquivo, dados: await lerArquivo(arquivo) });
      window.scrollTo(0, 0);
    } catch (e) {
      setErro(e instanceof ErroDeArquivo ? e.message : "Não deu para abrir esse arquivo.");
    }
    setLendo(false);
  }

  if (lido) {
    const { capa, estimada, titulo, autor, genero, paginas } = lido.dados;
    const inicial: Inicial = livro
      ? { ...livro.dados, genero: livro.dados.genero || genero, paginas: paginas ?? livro.dados.paginas }
      : { titulo, autor, genero, paginas, folder_id: pastaInicial ?? null };
    return (
      <FormLivro titulo="Confira o livro" pastas={pastas} etiquetasSalvas={etiquetas} inicial={inicial} arquivo={lido.arquivo} livroId={livro?.id}
        capaUrl={livro?.capaUrl} capaDoArquivo={livro?.capaUrl ? null : capa} paginasEstimadas={estimada} aoVoltar={() => setLido(null)} />
    );
  }
  return (
    <div className="secoes">
      <h1>{livro ? "Adicionar arquivo" : "Adicionar livro"}</h1>
      <section className={`cartao cartao-laranja soltar${sobre ? " soltar-sobre" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setSobre(true); }} onDragLeave={() => setSobre(false)}
        onDrop={(e) => { e.preventDefault(); escolher(e.dataTransfer.files[0]); }}>
        <p className="soltar-texto">{livro ? `Escolha o arquivo de ${livro.dados.titulo}.` : "Escolha o arquivo e o Devora preenche capa, título e autor. Você só confere."}</p>
        <label className="bt bt-claro bt-largo">{lendo ? "Lendo o arquivo" : "Escolher arquivo"}
          <EntradaArquivo accept={ACEITA} disabled={lendo} aoEscolher={escolher} />
        </label>
        <p>EPUB, PDF, MOBI, AZW3, FB2, CBZ ou TXT. Até 50 MB.</p>
        {erro && <p className="aviso aviso-caixa" role="alert">{erro}</p>}
      </section>
      <OndeAchar gratis={gratis} titulo={livro?.dados.titulo} />
      <div className="lado-a-lado">
        {PASSOS.map(([nome, passos]) => (
          <section key={nome} className="cartao">
            <h2>{nome}</h2>
            <ol className="instrucoes">{passos.map(([a, b]) => <li key={a}><span><strong>{a}</strong> {b}</span></li>)}</ol>
          </section>
        ))}
      </div>
      <p className="secundario">Só você vê os seus livros. Arquivos com proteção (DRM) não abrem.</p>
    </div>
  );
}
