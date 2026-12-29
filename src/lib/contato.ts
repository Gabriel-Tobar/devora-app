import "server-only";

const MENSAGEM = "Oi! Achei um problema no app da Devora.\n\nO que aconteceu: ";

/** Conversa no WhatsApp com a mensagem começada. O número fica em WHATSAPP_CONTATO, fora do código, que é público. */
export function linkDoWhatsApp() {
  const numero = process.env.WHATSAPP_CONTATO?.replace(/\D/g, "");
  return numero ? `https://wa.me/${numero}?${new URLSearchParams({ text: MENSAGEM })}`.replaceAll("+", "%20") : null;
}
