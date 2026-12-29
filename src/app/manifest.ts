import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Devora", short_name: "Devora", description: "Sua estante e seu leitor particular.", lang: "pt-BR",
    id: "/", start_url: "/", scope: "/", display: "standalone", background_color: "#F6F5F2", theme_color: "#F6F5F2",
    icons: [
      { src: "/icones/192.png", sizes: "192x192", type: "image/png" },
      { src: "/icones/512.png", sizes: "512x512", type: "image/png" },
      { src: "/icones/512-recorte.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
