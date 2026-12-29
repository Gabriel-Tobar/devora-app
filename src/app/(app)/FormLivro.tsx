"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { EntradaArquivo } from "@/componentes/EntradaArquivo";
import { Botao } from "@/componentes/Botao";
import { Campo } from "@/componentes/Campo";
import { Capa, comoModelo } from "@/componentes/Capa";
import { Icone } from "@/componentes/Icones";
import { Selecao } from "@/componentes/Selecao";
import { reduzirImagem } from "@/lib/imagem";
import { formatoDoArquivo, oQueFalta, STATUS, textoFalta } from "@/lib/livros/regras";
import type { Livro, Pasta, StatusLivro } from "@/lib/supabase/tipos";
import { Etiquetas } from "./Etiquetas";
import { salvarLivro } from "./livros-acoes";

export type Inicial = Partial<Pick<Livro, "titulo" | "autor" | "genero" | "paginas" | "status" | "folder_id" | "etiquetas" | "capa_modelo" | "capa_path">>;

type Props = {
  titulo: string; pastas: Pick<Pasta, "id" | "nome">[]; inicial: Inicial; etiquetasSalvas: string[];
  livroId?: string; temArquivo?: boolean; capaUrl?: string | null;
  arquivo?: File; capaDoArquivo?: Blob | null; paginasEstimadas?: boolean;
  aoVoltar: () => void;
};

export function FormLivro(p: Props) {
  const router = useRouter();
  const [titulo, setTitulo] = useState(p.inicial.titulo ?? "");
  const [autor, setAutor] = useState(p.inicial.autor ?? "");
  const [genero, setGenero] = useState(p.inicial.genero ?? "");
  const [paginas, setPaginas] = useState(p.inicial.paginas ? String(p.inicial.paginas) : "");
  const [status, setStatus] = useState<StatusLivro>(p.inicial.status ?? "fila");
  const [pasta, setPasta] = useState(p.inicial.folder_id ?? "");
  const [etiquetas, setEtiquetas] = useState(p.inicial.etiquetas ?? []);
  const modelo = comoModelo(p.inicial.capa_modelo ?? null); // capa automática quando não há imagem
  const [capaNova, setCapaNova] = useState<Blob | null>(p.capaDoArquivo ?? null);
  const usaAntiga = Boolean(p.capaUrl) && !p.capaDoArquivo;
  const [erro, setErro] = useState<string>();
  const [salvando, setSalvando] = useState(false);

  const previa = useMemo(() => (capaNova ? URL.createObjectURL(capaNova) : null), [capaNova]);
  useEffect(() => () => { if (previa) URL.revokeObjectURL(previa); }, [previa]);
  const imagem = previa ?? (usaAntiga ? p.capaUrl : null);

  const campos = {
    titulo, autor, genero, paginas: paginas.trim() === "" ? null : Number(paginas),
    capa_modelo: modelo, capa_path: null,
  };
  const falta = oQueFalta(campos, Boolean(p.arquivo || p.temArquivo));

  async function trocarCapa(f: File) {
    try {
      setCapaNova(await reduzirImagem(f, 500, 750));
      setErro(undefined);
    } catch {
      setErro("Essa imagem não abriu. Tente JPG, PNG ou WebP.");
    }
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    if (falta.length || salvando) return;
    setSalvando(true);
    setErro(undefined);
    const supabase = (await import("@/lib/supabase/navegador")).clienteNavegador();
    const enviados: [string, string][] = [];
    const limpar = () => Promise.all(enviados.map(([b, c]) => supabase.storage.from(b).remove([c])));
    try {
      const { data } = await supabase.auth.getUser();
      if (!data.user) throw new Error("sessao");
      const id = p.livroId ?? crypto.randomUUID();
      const enviar = async (balde: string, nome: string, corpo: Blob, contentType?: string) => {
        const caminho = `${data.user.id}/${nome}`;
        const { error } = await supabase.storage.from(balde).upload(caminho, corpo, { contentType, cacheControl: "31536000" });
        if (error) throw error;
        enviados.push([balde, caminho]);
        return caminho;
      };
      const unico = crypto.randomUUID().slice(0, 8);
      const formato = p.arquivo && formatoDoArquivo(p.arquivo.name);
      const arquivo = p.arquivo && formato
        ? { path: await enviar("livros", `${id}-${unico}.${formato}`, p.arquivo), formato } : undefined;
      const capa_path = capaNova
        ? await enviar("capas", `${id}-${unico}.jpg`, capaNova, "image/jpeg")
        : usaAntiga ? p.inicial.capa_path ?? null : null;
      const r = await salvarLivro({
        ...campos, id, novo: !p.livroId, arquivo, capa_path, status, folder_id: pasta || null, etiquetas: etiquetas,
      });
      if (r.erro) { await limpar(); setErro(r.erro); setSalvando(false); return; }
      router.replace(`/livro/${id}`);
    } catch {
      await limpar().catch(() => {});
      setErro("Não deu para enviar. Confira a conexão e tente de novo.");
      setSalvando(false);
    }
  }

  return (
    <form onSubmit={salvar} className="pilha estreito sem-menu">
      <header className="topo">
        <Botao variante="icone" aria-label="Voltar" onClick={p.aoVoltar} disabled={salvando}><Icone nome="voltar" /></Botao>
        <div className="topo-titulo"><h1>{p.titulo}</h1></div>
      </header>
      <div className="form-capa">
        <Capa titulo={titulo || "Título"} autor={autor} modelo={modelo} imagem={imagem} />
        <div className="pilha">
          <label className="bt bt-principal">{imagem ? "Trocar capa" : "Escolher imagem"}
            <EntradaArquivo accept="image/jpeg,image/png,image/webp" aoEscolher={trocarCapa} />
          </label>
          {!imagem && <p className="secundario">Sem imagem, o Devora monta a capa com o título e o autor.</p>}
        </div>
      </div>
      <Campo rotulo="Título" value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={300} />
      <Campo rotulo="Autor" value={autor} onChange={(e) => setAutor(e.target.value)} maxLength={300} />
      <div className="duas">
        <Campo rotulo="Gênero" value={genero} onChange={(e) => setGenero(e.target.value)} maxLength={80} />
        <Campo rotulo="Páginas" value={paginas} onChange={(e) => setPaginas(e.target.value.replace(/\D/g, ""))} inputMode="numeric" maxLength={6}
          ajuda={p.paginasEstimadas && paginas === String(p.inicial.paginas) ? "Estimativa. Ajuste se souber." : undefined} />
        <Selecao rotulo="Status" valor={status} opcoes={Object.entries(STATUS)} aoMudar={(v) => setStatus(v as StatusLivro)} />
        <Selecao rotulo="Pasta" valor={pasta} opcoes={[["", "Sem pasta"], ...p.pastas.map((x) => [x.id, x.nome] as const)]} aoMudar={setPasta} />
      </div>
      <Etiquetas escolhidas={etiquetas} salvas={p.etiquetasSalvas} aoMudar={setEtiquetas} />
      <p className="aviso" role="status">{textoFalta(falta)}</p>
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <Botao type="submit" largo disabled={falta.length > 0 || salvando}>{salvando ? "Salvando" : "Salvar livro"}</Botao>
    </form>
  );
}
