import type { Metadata, Viewport } from "next";
import { Literata, Poppins } from "next/font/google";
import { Abertura } from "@/componentes/Abertura";
import { PrepararApp } from "@/componentes/Instalar";
import "./globals.css";

// Fonte da interface: para trocar, basta mudar aqui.
const interfaceApp = Poppins({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600"], variable: "--fonte-interface" });
const leitura = Literata({ subsets: ["latin", "latin-ext"], variable: "--fonte-leitura" });

export const metadata: Metadata = {
  title: "DEVORA",
  appleWebApp: { capable: true, title: "DEVORA", statusBarStyle: "default" },
  description: "Sua estante e seu leitor particular.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#F6F5F2", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // A abertura marca o <html> antes de o React assumir, por isso o suppressHydrationWarning.
    <html suppressHydrationWarning lang="pt-BR" className={`${interfaceApp.variable} ${leitura.variable}`}>
      <body>
        <script async src="/massa.js" />
        <Abertura />
        <PrepararApp />
        {children}
      </body>
    </html>
  );
}
