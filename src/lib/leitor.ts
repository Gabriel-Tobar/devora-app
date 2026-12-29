export type Preferencias = { tamanho: number; fundo: string; letra: string; noite: boolean };
export const PADRAO: Preferencias = { tamanho: 18, fundo: "#F6F5F2", letra: "#141414", noite: false };
/** Modo Noite: marrom quase preto e letra âmbar, sem branco nem azul. As cores da pessoa continuam guardadas para o dia. */
export const NOITE = { fundo: "#17110B", letra: "#E2C49A" } as const;
/** As cores que valem agora. */
export const coresDe = (p: Preferencias) => (p.noite ? NOITE : { fundo: p.fundo, letra: p.letra });
export const TAMANHO = { min: 14, max: 40, passo: 2 };
export const FUNDOS = [["#F6F5F2", "Claro"], ["#FFFFFF", "Branco"], ["#DEDBD5", "Areia"], ["#141414", "Preto"]] as const;
export const LETRAS = [["#141414", "Preta"], ["#5E5B57", "Cinza"], ["#FF5A1F", "Laranja"], ["#F6F5F2", "Clara"]] as const;

const ehCor = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);

/** Aceita qualquer coisa vinda do banco ou da tela e devolve algo válido. */
export function lerPreferencias(valor: unknown): Preferencias {
  const v = (valor && typeof valor === "object" ? valor : {}) as Record<string, unknown>;
  const t = Number(v.tamanho);
  return {
    tamanho: Number.isFinite(t) && t > 0 ? Math.min(TAMANHO.max, Math.max(TAMANHO.min, Math.round(t))) : PADRAO.tamanho,
    fundo: ehCor(v.fundo) ? v.fundo.toUpperCase() : PADRAO.fundo,
    letra: ehCor(v.letra) ? v.letra.toUpperCase() : PADRAO.letra,
    noite: v.noite === true,
  };
}

/** Contraste entre duas cores (1 a 21). Abaixo de 4,5 o texto cansa. */
export function contraste(a: string, b: string) {
  const luz = (c: string) => {
    const [r, g, z] = [1, 3, 5].map((i) => {
      const v = parseInt(c.slice(i, i + 2), 16) / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * z;
  };
  const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** As cores casam com a regra da tabela highlights. */
export const CORES_GRIFO = [
  ["#FF9A6E", "Laranja"], ["#FFD9C7", "Pêssego"], ["#D2CEC7", "Cinza"], ["#FFE066", "Amarelo"], ["#A8E6A1", "Verde"], ["#9FD3FF", "Azul"], ["#FFB3D1", "Rosa"],
] as const;
/** Pêssego e cinza seguem valendo em grifos antigos; para escolher, só cores bem diferentes entre si. */
export const PARA_GRIFAR = CORES_GRIFO.filter(([, nome]) => nome !== "Pêssego" && nome !== "Cinza");
export const CORES: string[] = CORES_GRIFO.map(([c]) => c);
