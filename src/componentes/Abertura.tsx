import { Massa } from "./Massa";

// Roda antes da primeira pintura, para o app não piscar por baixo. Uma vez por sessão, e nunca com movimento reduzido.
// O teste e2e desliga por localStorage (playwright.config.ts).
const DECIDIR = `try{if(!sessionStorage.abertura&&localStorage.abertura!=="nao"&&!matchMedia("(prefers-reduced-motion: reduce)").matches){sessionStorage.abertura="1";document.documentElement.dataset.abertura="entrando"}}catch{}`;

/** Tela de entrada: só a logo. O elemento fica escondido por CSS quando <html> não tem data-abertura. */
export function Abertura() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: DECIDIR }} />
      <div className="abertura" aria-hidden="true"><Massa modo="abertura" /></div>
    </>
  );
}
