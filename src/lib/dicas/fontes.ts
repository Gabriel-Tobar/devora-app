/** Acervos e lojas com autorização para distribuir. Nenhum link daqui pode levar a cópia pirata. */
export const FONTES: { nome: string; oque: string; tipo: "De graça" | "Empréstimo" | "Loja"; url: (busca: string) => string }[] = [
  { nome: "Project Gutenberg", tipo: "De graça", oque: "Clássicos em português. Escolha EPUB.",
    url: (b) => (b ? `https://www.gutenberg.org/ebooks/search/?${new URLSearchParams({ query: `${b} l.pt` })}` : "https://www.gutenberg.org/browse/languages/pt") },
  { nome: "Wikisource", tipo: "De graça", oque: "Obras em domínio público, com botão para baixar em EPUB.",
    url: (b) => `https://pt.wikisource.org/w/index.php?${new URLSearchParams({ search: b })}` },
  { nome: "Domínio Público", tipo: "De graça", oque: "Acervo do governo, em PDF. Lá, digite o título de novo.",
    url: () => "http://www.dominiopublico.gov.br/pesquisa/PesquisaObraForm.jsp" },
  { nome: "SciELO Livros", tipo: "De graça", oque: "Livros de universidades, em PDF e EPUB.",
    url: (b) => (b ? `https://books.scielo.org/search/?${new URLSearchParams({ lang: "pt", index: "tw", where: "BOOK", q: b })}` : "https://books.scielo.org/") },
  { nome: "BibliON", tipo: "Empréstimo", oque: "Biblioteca digital grátis, com livros atuais. A leitura é no app dela.",
    url: () => "https://www.biblion.org.br/" },
  { nome: "Google Play Livros", tipo: "Loja", oque: "Para comprar. Os que vêm sem proteção (DRM) abrem aqui.",
    url: (b) => `https://play.google.com/store/${b ? "search" : "books"}?${new URLSearchParams({ ...(b ? { q: b, c: "books" } : {}), hl: "pt_BR", gl: "BR" })}` },
];
