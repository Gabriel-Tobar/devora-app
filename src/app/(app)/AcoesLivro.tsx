"use client";

import { useState, useTransition } from "react";
import { Botao } from "@/componentes/Botao";
import { Janela } from "@/componentes/Janela";
import { MenuPontos } from "@/componentes/MenuPontos";
import { useRecado } from "@/componentes/Recados";
import { apagarLivro, favoritar, moverLivro, trazerLivro } from "./livros-acoes";

type Pasta = { id: string; nome: string };
type Props = { id: string; titulo: string; pasta: string | null; favorito: boolean; pastas: Pasta[] };
const SEM_CONEXAO: { erro?: string; ok?: string } = { erro: "Sem conexão. Tente de novo." };

/** Exclui e oferece Desfazer. O recado fica no layout, então vale mesmo depois de o livro sumir da tela. */
export function useExcluirLivro() {
  const recado = useRecado();
  return async (id: string, titulo: string) => {
    const r = await apagarLivro(id).catch(() => SEM_CONEXAO);
    if (!r.erro) {
      recado({ texto: `${titulo} saiu da estante.`, desfazer: async () => {
        const volta = await trazerLivro(id).catch(() => SEM_CONEXAO);
        recado({ texto: volta.erro ?? `${titulo} voltou para a estante.` });
      } });
    }
    return r.erro;
  };
}

/** Três pontos em cima da capa: favoritar, editar, mudar de pasta, falar na comunidade e excluir. */
export function AcoesLivro({ id, titulo, pasta, favorito, pastas }: Props) {
  const [janela, setJanela] = useState<"pasta" | "excluir" | null>(null);
  const [erro, setErro] = useState<string>();
  const [ocupado, iniciar] = useTransition();
  const recado = useRecado(), excluir = useExcluirLivro();
  const abrir = (j: "pasta" | "excluir") => { setErro(undefined); setJanela(j); };

  const mover = (para: string | null, de = pasta, volta = false) => iniciar(async () => {
    const r = await moverLivro(id, para).catch(() => SEM_CONEXAO);
    if (r.erro) return volta ? recado({ texto: r.erro }) : setErro(r.erro);
    setJanela(null);
    const nome = pastas.find((p) => p.id === para)?.nome;
    recado({ texto: nome ? `${titulo} foi para ${nome}.` : `${titulo} saiu da pasta.`, desfazer: volta ? undefined : () => mover(de, para, true) });
  });

  return (
    <>
      <MenuPontos rotulo={`Opções de ${titulo}`} className="pontos-capa" itens={[
        { nome: favorito ? "Tirar dos favoritos" : "Favoritar", icone: "curtir", aoEscolher: () => iniciar(async () => { const r = await favoritar(id, !favorito).catch(() => SEM_CONEXAO); recado({ texto: r.erro ?? r.ok! }); }) },
        { nome: "Editar", icone: "lapis", href: `/livro/${id}/editar` },
        { nome: "Mudar de pasta", icone: "pasta", aoEscolher: () => abrir("pasta") },
        { nome: "Falar na comunidade", icone: "comentar", href: `/comunidade?livro=${id}` },
        { nome: "Excluir", icone: "lixeira", aoEscolher: () => abrir("excluir") },
      ]} />
      {janela === "pasta" && (
        <Janela titulo="Mudar de pasta" aoFechar={() => setJanela(null)}>
          <p className="secundario">Para onde vai {titulo}?</p>
          <div className="escolhas">
            {pastas.map((p) => <Botao key={p.id} variante="neutro" largo aria-pressed={p.id === pasta} disabled={ocupado} onClick={() => (p.id === pasta ? setJanela(null) : mover(p.id))}>{p.nome}</Botao>)}
            {pasta && <Botao variante="contorno" largo disabled={ocupado} onClick={() => mover(null)}>Tirar da pasta</Botao>}
            <Botao href="/estante?nova=1" variante="texto" largo onClick={() => setJanela(null)}>Criar pasta</Botao>
          </div>
          {erro && <p className="aviso" role="alert">{erro}</p>}
        </Janela>
      )}
      {janela === "excluir" && (
        <Janela titulo="Excluir livro?" aoFechar={() => setJanela(null)}>
          <p>{titulo} sai da estante com o arquivo, os grifos e as anotações. Dá para desfazer logo depois.</p>
          {erro && <p className="aviso" role="alert">{erro}</p>}
          <div className="linha linha-igual">
            <Botao variante="contorno" autoFocus onClick={() => setJanela(null)}>Cancelar</Botao>
            <Botao disabled={ocupado} onClick={() => iniciar(async () => { const e = await excluir(id, titulo); if (e) setErro(e); else setJanela(null); })}>{ocupado ? "Excluindo" : "Excluir"}</Botao>
          </div>
        </Janela>
      )}
    </>
  );
}
