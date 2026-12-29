const TRACOS = {
  hoje: "M12 5.5C9.8 4.3 7 4 3 4v15c4 0 6.8.3 9 1.5 2.2-1.2 5-1.5 9-1.5V4c-4 0-6.8.3-9 1.5ZM12 5.5v15",
  estante: "M4 4h4v16H4ZM8 7h4v13H8ZM13.5 5.3l3.8-1 3.7 14.7-3.8 1Z",
  adicionar: "M12 5v14M5 12h14",
  trechos: "M9 12.5H4.5V7H9v5.5c0 2.8-1.2 4.5-3.5 5M19.5 12.5H15V7h4.5v5.5c0 2.8-1.2 4.5-3.5 5",
  perfil: "M16 7.9a4 4 0 1 1-8 0a4 4 0 1 1 8 0ZM4 21a8 8 0 0 1 16 0",
  voltar: "M14.5 5.5L8 12l6.5 6.5",
} as const;

export type NomeIcone = keyof typeof TRACOS;

export function Icone({ nome, tamanho = 24 }: { nome: NomeIcone; tamanho?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={tamanho} height={tamanho} fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={TRACOS[nome]} />
    </svg>
  );
}
