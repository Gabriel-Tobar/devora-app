"use client";

import { useState, useTransition } from "react";
import { EntradaArquivo } from "@/componentes/EntradaArquivo";
import { Avatar } from "@/componentes/Avatar";
import { Botao } from "@/componentes/Botao";
import { reduzirImagem } from "@/lib/imagem";
import { clienteNavegador } from "@/lib/supabase/navegador";
import { salvarFoto, type EstadoPerfil } from "./acoes";

export function FotoPerfil({ id, nome, foto }: { id: string; nome: string; foto: string | null }) {
  const [estado, setEstado] = useState<EstadoPerfil>({});
  const [ocupado, iniciar] = useTransition();

  const trocar = (f: File) => iniciar(async () => {
    let jpg: Blob;
    try { jpg = await reduzirImagem(f, 512, 512, true); }
    catch { return setEstado({ erro: "Essa imagem não abriu. Tente JPG, PNG ou WebP." }); }
    const balde = clienteNavegador().storage.from("fotos");
    const caminho = `${id}/${crypto.randomUUID()}.jpg`;
    const { error } = await balde.upload(caminho, jpg, { contentType: "image/jpeg" });
    if (error) return setEstado({ erro: "Não deu para enviar a foto. Confira a conexão." });
    const r = await salvarFoto(caminho);
    if (r.erro) await balde.remove([caminho]);
    setEstado(r);
  });

  return (
    <div className="pilha">
      <div className="linha">
        <Avatar nome={nome} foto={foto} />
        <label className={`bt bt-principal${ocupado ? " bt-ocupado" : ""}`}>{ocupado ? "Enviando" : "Trocar foto"}
          <EntradaArquivo accept="image/jpeg,image/png,image/webp" disabled={ocupado} aoEscolher={trocar} />
        </label>
        {foto && <Botao variante="texto" disabled={ocupado} onClick={() => iniciar(async () => setEstado(await salvarFoto(null)))}>Tirar foto</Botao>}
      </div>
      {estado.erro && <p className="aviso" role="alert">{estado.erro}</p>}
      {estado.ok && <p className="aviso" role="status">{estado.ok}</p>}
    </div>
  );
}
