export function Avatar({ nome, foto, tamanho = 104 }: { nome: string; foto: string | null; tamanho?: number }) {
  return (
    <span className="avatar" style={{ width: tamanho, height: tamanho, fontSize: tamanho * 0.42 }} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- URL assinada de curta duração */}
      {foto ? <img src={foto} alt="" /> : nome.charAt(0).toUpperCase()}
    </span>
  );
}
