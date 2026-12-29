import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  // Voltar a uma tela recém-vista é na hora. Toda ação que muda algo limpa essa memória.
  experimental: { staleTimes: { dynamic: 30, static: 180 } },
  // As capas oficiais passam pelo nosso servidor: chegam menores e o Open Library não vê quem está lendo.
  images: { remotePatterns: [{ protocol: "https", hostname: "covers.openlibrary.org", pathname: "/b/id/**" }], minimumCacheTTL: 60 * 60 * 24 * 30 },
  // A aba Trechos virou Comunidade. Quem salvou o endereço antigo não cai em erro.
  async redirects() { return [{ source: "/trechos", destination: "/comunidade", permanent: false }]; },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }, { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" }] },
    ];
  },
};

export default nextConfig;
