/** Reduz e converte para JPEG no próprio navegador, antes de enviar. */
export async function reduzirImagem(origem: Blob, largura: number, altura: number, cortar = false): Promise<Blob> {
  const img = await createImageBitmap(origem);
  const tela = document.createElement("canvas");
  let [sx, sy, sl, sa] = [0, 0, img.width, img.height];
  if (cortar) {
    const e = Math.min(img.width / largura, img.height / altura);
    [sl, sa] = [largura * e, altura * e];
    [sx, sy] = [(img.width - sl) / 2, (img.height - sa) / 2];
  }
  const escala = Math.min(1, largura / sl, altura / sa);
  tela.width = Math.max(1, Math.round(sl * escala));
  tela.height = Math.max(1, Math.round(sa * escala));
  const c = tela.getContext("2d")!;
  c.fillStyle = "#fff";
  c.fillRect(0, 0, tela.width, tela.height);
  c.drawImage(img, sx, sy, sl, sa, 0, 0, tela.width, tela.height);
  img.close();
  return new Promise((ok, falha) =>
    tela.toBlob((b) => (b ? ok(b) : falha(new Error("imagem"))), "image/jpeg", 0.86));
}
