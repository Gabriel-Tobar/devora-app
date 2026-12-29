// Deixa a Devora instalável e abre uma tela própria quando não há internet.
// Páginas e dados da pessoa nunca ficam guardados aqui: só arquivos públicos do app.
const CACHE = "devora-1";
const SEM_INTERNET = "/sem-internet.html";
const ICONE = "/icones/192.png";
const LIMITE = 200;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll([SEM_INTERNET, ICONE])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const nome of await caches.keys()) if (nome !== CACHE) await caches.delete(nome);
    await self.clients.claim();
  })());
});

async function doApp(pedido) {
  const cache = await caches.open(CACHE);
  const guardado = await cache.match(pedido);
  if (guardado) return guardado;
  const resposta = await fetch(pedido);
  if (resposta.ok) {
    await cache.put(pedido, resposta.clone());
    // Cada publicação traz arquivos com outro nome: os mais antigos saem.
    const chaves = (await cache.keys()).filter((k) => k.url.includes("/_next/static/"));
    await Promise.all(chaves.slice(0, Math.max(0, chaves.length - LIMITE)).map((k) => cache.delete(k)));
  }
  return resposta;
}

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).catch(async () => (await caches.match(SEM_INTERNET)) ?? Response.error()));
  } else if (url.pathname.startsWith("/_next/static/")) {
    e.respondWith(doApp(e.request));
  } else if (url.pathname === ICONE) {
    e.respondWith(fetch(e.request).catch(async () => (await caches.match(ICONE)) ?? Response.error()));
  }
});
