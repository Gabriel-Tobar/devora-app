"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { flushSync } from "react-dom";
import { Avatar } from "@/componentes/Avatar";
import { Botao } from "@/componentes/Botao";
import { Campo } from "@/componentes/Campo";
import { EntradaArquivo } from "@/componentes/EntradaArquivo";
import { Icone } from "@/componentes/Icones";
import { useRecado } from "@/componentes/Recados";
import { Selecao } from "@/componentes/Selecao";
import type { PostNaTela } from "@/lib/comunidade/dados";
import { ASSUNTO_MAXIMO, ESTANTE_TODA, LINK_MAXIMO, TEXTO_MAXIMO, type EscolhaDeLivro } from "@/lib/comunidade/regras";
import { reduzirImagem } from "@/lib/imagem";
import type { Resposta } from "../livros-acoes";
import { editarPost, publicar } from "./acoes";
import { useComunidade } from "./Contexto";
import { Texto } from "./Texto";

type Props = {
  livroInicial?: string;
  grifo?: { id: string; texto: string; livro: string } | null;
  respostaA?: string;
  /** Publicação que já existe: o formulário abre preenchido, sem o cartão em volta. */
  edicao?: PostNaTela;
  aoTerminar?: (salvou: boolean, post?: PostNaTela) => void;
};
type Imagem = { url: string | null; caminho?: string; arquivo?: Blob };

const comeco = (p: PostNaTela | undefined, livro = ""): EscolhaDeLivro => {
  if (!p) return livro;
  if (!p.livro) return "";
  return p.livro.modelo ? "manter" : p.livro.titulo === ESTANTE_TODA ? "estante" : "outro";
};

async function enviarImagem(eu: string, arquivo: Blob) {
  const balde = (await import("@/lib/supabase/navegador")).clienteNavegador().storage.from("publicacoes");
  const caminho = `${eu}/${crypto.randomUUID()}.jpg`;
  const { error } = await balde.upload(caminho, arquivo, { contentType: "image/jpeg" });
  return error ? null : { caminho, tirar: () => balde.remove([caminho]) };
}

export function Compor({ livroInicial, grifo = null, respostaA, edicao, aoTerminar }: Props) {
  const rota = useRouter();
  const { eu, livros } = useComunidade();
  const recado = useRecado(); // vale mesmo quando a página troca este formulário por outro vazio
  const area = useRef<HTMLTextAreaElement>(null);
  const inicial = () => ({
    texto: edicao?.texto ?? "", livro: comeco(edicao, livroInicial), assunto: comeco(edicao) === "outro" ? edicao!.livro!.titulo : "",
    link: edicao?.link ?? null as string | null, imagem: (edicao?.imagem ?? null) as Imagem | null,
  });
  const [c, setC] = useState(inicial);
  const [aviso, setAviso] = useState<{ erro?: string }>({});
  const [enviando, iniciar] = useTransition();
  const mudar = (parte: Partial<typeof c>) => { setC((a) => ({ ...a, ...parte })); setAviso({}); };
  const resta = TEXTO_MAXIMO - c.texto.length;
  const comentario = Boolean(respostaA ?? edicao?.respostaA), citacao = grifo ?? (edicao?.trecho ? { texto: edicao.trecho, livro: "" } : null);
  const rotulo = edicao ? "Editar texto" : comentario ? "Seu comentário" : "Nova publicação";
  const vazio = !c.texto.trim() && !citacao && !c.imagem && !c.link?.trim();

  // Libera a prévia da imagem quando ela sai da tela.
  const previa = c.imagem?.arquivo ? c.imagem.url : null;
  useEffect(() => () => { if (previa) URL.revokeObjectURL(previa); }, [previa]);
  useEffect(() => { if (edicao) { const a = area.current; a?.focus(); a?.setSelectionRange(a.value.length, a.value.length); } }, [edicao]);

  const escolherImagem = (f: File) => iniciar(async () => {
    try { const arquivo = await reduzirImagem(f, 1600, 1600); mudar({ imagem: { arquivo, url: URL.createObjectURL(arquivo) } }); }
    catch { setAviso({ erro: "Essa imagem não abriu. Tente JPG, PNG ou WebP." }); }
  });
  const arroba = () => {
    const a = area.current!, i = a.selectionStart, antes = c.texto.slice(0, i), marca = antes && !/\s$/.test(antes) ? " @" : "@";
    if (c.texto.length + marca.length > TEXTO_MAXIMO) return;
    flushSync(() => mudar({ texto: antes + marca + c.texto.slice(i) }));
    a.focus(); a.setSelectionRange(i + marca.length, i + marca.length);
  };

  const enviar = () => iniciar(async () => {
    const semConexao: Resposta = { erro: "Sem conexão. Seu texto continua aqui." };
    const nova = c.imagem?.arquivo ? await enviarImagem(eu.id, c.imagem.arquivo).catch(() => null) : undefined;
    if (nova === null) return setAviso({ erro: "Não deu para enviar a imagem. Confira a conexão." });
    const dados = { texto: c.texto, livro: c.livro, assunto: c.assunto, link: c.link ?? "", imagem: nova?.caminho ?? c.imagem?.caminho ?? null };
    if (edicao) {
      const r = await editarPost(edicao.id, edicao.trecho ? { ...dados, livro: "manter" } : dados).catch(() => ({ ...semConexao, post: undefined }));
      if (r.erro) { await nova?.tirar(); return setAviso(r); }
      return aoTerminar?.(true, r.post);
    }
    const r = await publicar({ ...dados, grifo: grifo?.id, respostaA }).catch(() => semConexao);
    if (r.erro) { await nova?.tirar(); return setAviso(r); }
    recado({ texto: r.ok! });
    setC({ texto: "", livro: "", assunto: "", link: null, imagem: null });
    if (grifo || livroInicial) rota.replace("/comunidade", { scroll: false });
  });

  const opcoes: (readonly [string, string])[] = [["", "Marcar um livro"],
    ...(edicao?.livro?.modelo ? [["manter", edicao.livro.titulo] as const] : []),
    ...(livros.length ? [["estante", ESTANTE_TODA] as const] : []), ["outro", "Outro livro ou assunto"],
    ...livros.map((l) => [l.id, l.titulo] as const)];

  return (
    <form className={edicao ? "compor compor-edicao" : "cartao compor"} aria-label={edicao ? "Editar publicação" : rotulo} onSubmit={(e) => { e.preventDefault(); enviar(); }}>
      {!edicao && <Avatar nome={eu.nome} foto={eu.foto} tamanho={44} />}
      <div className="compor-corpo">
        <Texto area={area} rotulo={rotulo} linhas={comentario ? 1 : 2} valor={c.texto} ocupado={enviando} aoMudar={(texto) => mudar({ texto })}
          dica={comentario ? "Escreva um comentário" : grifo ? "O que essa frase fez você pensar?" : "O que o seu livro fez você pensar hoje?"} />
        {citacao && (
          <div className="compor-grifo">
            <blockquote className="citacao">{citacao.texto}{citacao.livro && <cite>{citacao.livro}</cite>}</blockquote>
            {grifo && <Botao href="/comunidade" replace scroll={false} variante="icone" aria-label="Tirar o grifo"><Icone nome="fechar" tamanho={18} /></Botao>}
          </div>
        )}
        {c.imagem && (
          <div className="compor-imagem">
            {/* eslint-disable-next-line @next/next/no-img-element -- prévia local ou URL assinada de curta duração */}
            {c.imagem.url ? <img src={c.imagem.url} alt="Imagem da publicação" /> : <span className="secundario">Imagem da publicação</span>}
            <Botao variante="icone" aria-label="Tirar a imagem" disabled={enviando} onClick={() => mudar({ imagem: null })}><Icone nome="fechar" tamanho={18} /></Botao>
          </div>
        )}
        {c.link !== null && (
          <div className="compor-link">
            <Campo rotulo="Link" type="text" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="site.com/pagina" maxLength={LINK_MAXIMO} value={c.link} disabled={enviando}
              autoFocus={c.link === ""} onChange={(e) => mudar({ link: e.target.value })} />
            <Botao variante="icone" aria-label="Tirar o link" disabled={enviando} onClick={() => mudar({ link: null })}><Icone nome="fechar" tamanho={18} /></Botao>
          </div>
        )}
        {!comentario && !citacao && (
          <div className="compor-livro">
            <Selecao rotulo="Livro ou assunto" valor={c.livro} aoMudar={(livro) => mudar({ livro })} opcoes={opcoes} />
            {c.livro === "outro" && <Campo rotulo="Qual?" placeholder="Nome do livro ou assunto" maxLength={ASSUNTO_MAXIMO} value={c.assunto} disabled={enviando} autoFocus={!edicao} onChange={(e) => mudar({ assunto: e.target.value })} />}
          </div>
        )}
        <div className="compor-pe">
          <div className="compor-botoes">
            <label className="acao" title="Imagem"><Icone nome="imagem" tamanho={22} /><span className="so-leitor">Colocar imagem</span>
              <EntradaArquivo accept="image/jpeg,image/png,image/webp" disabled={enviando} aoEscolher={escolherImagem} />
            </label>
            <button type="button" className="acao" title="Link" aria-label="Colocar link" aria-pressed={c.link !== null} disabled={enviando} onClick={() => mudar({ link: c.link === null ? "" : null })}><Icone nome="link" tamanho={22} /></button>
            <button type="button" className="acao" title="Marcar alguém" aria-label="Marcar alguém" disabled={enviando} onClick={arroba}><Icone nome="arroba" tamanho={22} /></button>
          </div>
          {resta <= 100 && <span className={resta <= 40 ? "compor-conta compor-fim" : "compor-conta"} aria-label={`Restam ${resta} caracteres`}>{resta}</span>}
          {edicao && <Botao variante="texto" disabled={enviando} onClick={() => aoTerminar?.(false)}>Cancelar</Botao>}
          <Botao type="submit" disabled={enviando || vazio}>{edicao ? (enviando ? "Salvando" : "Salvar") : enviando ? "Publicando" : comentario ? "Comentar" : "Publicar"}</Botao>
        </div>
        {aviso.erro && <p className="aviso" role="alert">{aviso.erro}</p>}
      </div>
    </form>
  );
}
