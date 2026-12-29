/** Selo de perfil verificado: quem completou os primeiros passos. */
export function Selo({ tamanho = 20 }: { tamanho?: number }) {
  return (
    <svg className="selo" viewBox="0 0 24 24" width={tamanho} height={tamanho} role="img" aria-label="Perfil verificado">
      <path fill="var(--o)" d="M12 .8l2.7 2.1 3.4-.4 1.3 3.2 3.2 1.3-.4 3.4L24 12l-1.8 2.6.4 3.4-3.2 1.3-1.3 3.2-3.4-.4L12 24l-2.7-1.9-3.4.4-1.3-3.2L1.4 18l.4-3.4L0 12l1.8-1.6L1.4 7l3.2-1.3 1.3-3.2 3.4.4z" />
      <path d="M7.4 12.4l3.2 3.2 6-6.6" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
