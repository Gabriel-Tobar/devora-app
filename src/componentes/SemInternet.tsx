"use client";

import { useSyncExternalStore } from "react";

function ouvir(avisar: () => void) {
  addEventListener("online", avisar);
  addEventListener("offline", avisar);
  return () => { removeEventListener("online", avisar); removeEventListener("offline", avisar); };
}

export const useInternet = () => useSyncExternalStore(ouvir, () => navigator.onLine, () => true);

export function SemInternet() {
  return <div role="status">{!useInternet() && <p className="sem-internet">Sem internet. O que você mudar agora pode não ser salvo.</p>}</div>;
}
