const TRACOS = {
  hoje: "M12 5.5C9.8 4.3 7 4 3 4v15c4 0 6.8.3 9 1.5 2.2-1.2 5-1.5 9-1.5V4c-4 0-6.8.3-9 1.5ZM12 5.5v15",
  estante: "M4 4h4v16H4ZM8 7h4v13H8ZM13.5 5.3l3.8-1 3.7 14.7-3.8 1Z",
  adicionar: "M12 5v14M5 12h14",
  comunidade: "M16 20v-1.2a4 4 0 0 0-4-4H6.5a4 4 0 0 0-4 4V20M12.8 7.6a3.5 3.5 0 1 1-7 0a3.5 3.5 0 1 1 7 0ZM21.5 20v-1.2a4 4 0 0 0-3-3.9M15.8 4.2a3.5 3.5 0 0 1 0 6.8",
  comentar: "M20.5 11.5a8 8 0 0 1-11.7 7.1L3.5 20.5l1.9-5.3A8 8 0 1 1 20.5 11.5Z",
  curtir: "M12 20.2C5.5 15.8 3 12.4 3 8.9A4.9 4.9 0 0 1 12 6.2a4.9 4.9 0 0 1 9 2.7c0 3.5-2.5 6.9-9 11.3Z",
  lixeira: "M4 7h16M9.5 7V4.5h5V7M6 7l1 13h10l1-13M10 11v5M14 11v5",
  perfil: "M16 7.9a4 4 0 1 1-8 0a4 4 0 1 1 8 0ZM4 21a8 8 0 0 1 16 0",
  mais: "M5 12h.01M12 12h.01M19 12h.01",
  estrela: "M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 16.9l-5.3 2.8 1.1-5.9L3.5 9.7l5.9-.8Z",
  configuracoes: "M12 15.2a3.2 3.2 0 1 0 0-6.4a3.2 3.2 0 0 0 0 6.4ZM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 14H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1A2 2 0 1 1 7 4.2l.1.1A1.7 1.7 0 0 0 10 3.1V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.1a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z",
  voltar: "M14.5 5.5L8 12l6.5 6.5",
  avancar: "M9.5 5.5L16 12l-6.5 6.5",
  fechar: "M6 6l12 12M18 6L6 18",
  lapis: "M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 0l.5.5a2.1 2.1 0 0 1 0 3L8.5 19Z",
} as const;

export type NomeIcone = keyof typeof TRACOS;

export function Icone({ nome, tamanho = 24, cheio = false }: { nome: NomeIcone; tamanho?: number; cheio?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width={tamanho} height={tamanho} fill={cheio ? "currentColor" : "none"} stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={TRACOS[nome]} />
    </svg>
  );
}
