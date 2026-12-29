"use client";

import { useEffect, useState } from "react";
import { Botao } from "@/componentes/Botao";
import { Icone, type NomeIcone } from "@/componentes/Icones";
import { Janela } from "@/componentes/Janela";
import type { PostNaTela } from "@/lib/comunidade/dados";
import { clienteNavegador } from "@/lib/supabase/navegador";
import type { Desempenho as Dados } from "@/lib/supabase/tipos";

const NUMEROS: [keyof Omit<Dados, "mais_vista">, NomeIcone, string, um: string, varios: string][] = [
  ["pessoas", "olho", "Visualizações", "pessoa que viu", "pessoas que viram"],
  ["vezes", "hoje", "Apareceu", "vez na tela de alguém", "vezes na tela de alguém"],
  ["aberturas", "avancar", "Aberturas", "vez que abriram a conversa", "vezes que abriram a conversa"],
  ["curtidas", "curtir", "Curtidas", "pessoa que curtiu", "pessoas que curtiram"],
  ["comentarios", "comentar", "Comentários", "resposta na conversa", "respostas na conversa"],
];

function destaque(d: Dados) {
  if (d.mais_vista) return "É a sua publicação mais vista até agora.";
  if (!d.pessoas) return "Ninguém viu ainda. Os números aparecem conforme as pessoas passam por ela.";
  const reagiram = d.curtidas + d.comentarios;
  return reagiram ? `${d.pessoas === 1 ? "1 pessoa viu" : `${d.pessoas} pessoas viram`}, e você recebeu ${reagiram === 1 ? "1 reação" : `${reagiram} reações`}.` : "Já tem gente vendo. Falta a primeira reação.";
}

/** Os números de uma publicação, só para quem publicou. */
export function Desempenho({ post, aoFechar }: { post: PostNaTela; aoFechar: () => void }) {
  const [dados, setDados] = useState<Dados | "falhou" | null>(null);
  const [vez, setVez] = useState(0);
  useEffect(() => {
    let vale = true;
    clienteNavegador().rpc("desempenho", { p_post: post.id }, { get: true }).then(({ data }) => { if (vale) setDados(data?.[0] ?? "falhou"); }, () => { if (vale) setDados("falhou"); });
    return () => { vale = false; };
  }, [post.id, vez]);
  return (
    <Janela titulo="Desempenho" aoFechar={aoFechar}>
      {dados === "falhou" ? (
        <div className="pilha"><p role="alert">Não deu para buscar os números. Confira a conexão.</p><div><Botao variante="contorno" onClick={() => { setDados(null); setVez((v) => v + 1); }}>Tentar de novo</Botao></div></div>
      ) : (
        <>
          <p className="desempenho-destaque" aria-live="polite">{dados ? (post.privado ? "Só você vê esta publicação, então os números estão parados." : destaque(dados)) : "Contando"}</p>
          <dl className="desempenho" aria-busy={!dados}>
            {NUMEROS.map(([campo, icone, nome, um, varios]) => (
              <div key={campo}>
                <dt><Icone nome={icone} tamanho={18} cheio={campo === "curtidas"} />{nome}</dt>
                <dd>{dados ? dados[campo].toLocaleString("pt-BR") : "·"}<span className="secundario">{dados?.[campo] === 1 ? um : varios}</span></dd>
              </div>
            ))}
          </dl>
          <p className="secundario desempenho-nota">As suas próprias visitas não contam. Os números são só totais: quem viu não aparece para ninguém.</p>
        </>
      )}
    </Janela>
  );
}
