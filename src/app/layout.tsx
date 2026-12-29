import type { Metadata, Viewport } from "next";
import { Literata, Poppins } from "next/font/google";
import "./globals.css";

// Fonte da interface: para trocar, basta mudar aqui.
const interfaceApp = Poppins({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600"], variable: "--fonte-interface" });
const leitura = Literata({ subsets: ["latin", "latin-ext"], variable: "--fonte-leitura" });

export const metadata: Metadata = {
  title: { default: "Devora", template: "%s | Devora" },
  description: "Sua estante e seu leitor particular.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#F6F5F2", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${interfaceApp.variable} ${leitura.variable}`}>
      <body>{children}</body>
    </html>
  );
}
