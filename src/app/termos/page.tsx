import type { Metadata } from "next";
import Link from "next/link";
import { Botao } from "@/componentes/Botao";
import { Logo } from "@/componentes/Logo";

export const metadata: Metadata = { title: "Termos e privacidade | DEVORA" };

type Pergunta = { p: string; r: React.ReactNode };
const PARTES: { id: string; nome: string; perguntas: Pergunta[] }[] = [
  {
    id: "termos", nome: "Termos de uso", perguntas: [
      { p: "O que é a Devora?", r: <p>Um lugar para guardar e ler os seus livros digitais, marcar o que gostou e conversar com outras pessoas que leem. É um projeto independente, feito por Gabriel Tobar.</p> },
      { p: "Quanto custa?", r: <p>Nada. A Devora é de graça e não tem anúncios.</p> },
      { p: "Que livros posso colocar aqui?", r: <><p>Arquivos que você tem o direito de usar: os que comprou, os de domínio público e os que o autor liberou. A Devora não vende nem distribui livros e não retira a proteção (DRM) de nenhum arquivo.</p><p>Os livros e as capas pertencem aos seus autores e editoras. Você responde pelos arquivos que adiciona.</p></> },
      { p: "O que não vale na comunidade?", r: <><p>Para a conversa ser boa para todo mundo, não publique:</p><ul><li>ofensa, ameaça, assédio ou discriminação;</li><li>livros inteiros, cópias piratas ou links para elas;</li><li>dados pessoais de outra pessoa;</li><li>propaganda repetida, golpe ou conteúdo ilegal.</li></ul><p>Publicações assim podem ser retiradas, e a conta pode sair da comunidade.</p></> },
      { p: "De quem é o que eu publico?", r: <p>Seu. Ao publicar, você só permite que a Devora mostre aquilo para quem tem conta. Você pode editar, deixar só para você ou excluir quando quiser.</p> },
      { p: "A Devora pode sair do ar ou mudar?", r: <p>Pode. O serviço é oferecido como está, sem garantia de funcionar o tempo todo. Guarde uma cópia dos seus arquivos. Se estes termos mudarem, a data no alto da página muda junto.</p> },
      { p: "Tem idade mínima?", r: <p>Se você tem menos de 18 anos, use a Devora com a autorização de quem é responsável por você.</p> },
    ],
  },
  {
    id: "privacidade", nome: "Privacidade", perguntas: [
      { p: "O que as outras pessoas veem?", r: <><p>Quem tem conta na Devora vê:</p><ul><li>seu nome, seu @, sua foto e sua bio;</li><li>seu elo, seus pontos no Mordômetro, seu lugar na classificação e seus selos;</li><li>quantos livros você devorou, só o total;</li><li>os livros que você marcar como favoritos, com título, autor e capa;</li><li>o que você publica, comenta e curte na comunidade, com a capa do livro que você marcar.</li></ul></> },
      { p: "O que fica só comigo?", r: <p>Seu e-mail, seus arquivos, o resto da estante, as pastas, os grifos, as anotações, as notas e o progresso da leitura. Um grifo só aparece para os outros se você escolher compartilhar. Uma publicação marcada como “só você vê” também não aparece para mais ninguém.</p> },
      { p: "Quem publica fica sabendo que eu vi?", r: <p>Não. Quem publica vê só totais, como quantas pessoas viram, quantas curtiram e quantas comentaram. Para somar, a Devora guarda que a sua conta viu a publicação, e isso não aparece para ninguém. Curtidas e comentários continuam como antes: o comentário tem o seu nome.</p> },
      { p: "Alguém da Devora consegue ver meus dados?", r: <p>Quem cuida do projeto tem acesso técnico ao banco de dados, para manter tudo funcionando e resolver problemas. Esse acesso não é usado para outra coisa.</p> },
      { p: "Vocês vendem dados ou mostram anúncios?", r: <p>Não. Seus dados não são vendidos nem usados em propaganda, e a Devora não usa ferramentas de rastreamento.</p> },
    ],
  },
  {
    id: "dados", nome: "Seus dados", perguntas: [
      { p: "Quais dados a Devora guarda?", r: <ul><li>nome, e-mail e senha (a senha fica embaralhada, ninguém consegue ler);</li><li>foto e bio, se você colocar;</li><li>os livros que você adiciona, com capas, pastas, grifos, anotações, notas, favoritos e progresso;</li><li>o que você publica, comenta e curte na comunidade, e quais publicações já apareceram para você;</li><li>seus pontos e de onde vieram: livro terminado, publicação ou visita do dia;</li><li>os selos que você ganhou e quando;</li><li>seus ajustes de leitura e as respostas às dicas de livros.</li></ul> },
      { p: "Para que eles servem?", r: <p>Para o app funcionar: abrir sua conta, mostrar sua estante em qualquer aparelho, lembrar a página em que você parou e montar a comunidade.</p> },
      { p: "Onde eles ficam?", r: <p>O banco de dados e os arquivos ficam no Supabase, em servidores em São Paulo. O site é hospedado na Vercel, que registra dados técnicos de acesso, como o endereço IP. As duas empresas só guardam e transmitem os dados para a Devora funcionar.</p> },
      { p: "A Devora usa cookies?", r: <p>Só o que mantém você dentro da conta. Nenhum cookie de propaganda.</p> },
      { p: "O que acontece quando eu excluo um livro?", r: <p>Ele sai da estante na hora e dá para desfazer logo em seguida. O arquivo, a capa, os grifos e as anotações são apagados de vez na próxima vez que você abrir a Devora, passada uma hora.</p> },
      { p: "Como corrijo meus dados ou apago a conta?", r: <p>Nome, foto e bio você muda em Perfil, e pode excluir livros e publicações quando quiser. Para apagar a conta inteira, receber uma cópia dos seus dados ou tirar uma dúvida, fale com Gabriel Tobar, responsável pela Devora, em Configurações, no cartão “Achou um problema?”. Esses direitos são garantidos pela Lei Geral de Proteção de Dados (LGPD).</p> },
    ],
  },
];

export default function PaginaTermos() {
  return (
    <main className="termos">
      <header className="termos-topo">
        <Link href="/" aria-label="Devora, ir para o início"><Logo largura={150} /></Link>
        <Botao href="/" variante="neutro">Voltar</Botao>
      </header>
      <div className="termos-abre">
        <h1>Termos, privacidade e dados</h1>
        <p>As regras da Devora em perguntas e respostas, sem letra miúda.</p>
        <p className="secundario">Atualizado em 29 de dezembro de 2026</p>
      </div>
      <nav className="termos-indice" aria-label="Nesta página">{PARTES.map((s) => <a key={s.id} href={`#${s.id}`}>{s.nome}</a>)}</nav>
      {PARTES.map((s) => (
        <section key={s.id} id={s.id} aria-labelledby={`t-${s.id}`}>
          <h2 id={`t-${s.id}`}>{s.nome}</h2>
          {s.perguntas.map(({ p, r }) => <article key={p} className="cartao"><h3>{p}</h3>{r}</article>)}
        </section>
      ))}
      <footer className="termos-fim">
        <Botao href="/">Voltar para a Devora</Botao>
        <p className="secundario">© 2026 Devora. Todos os direitos reservados.</p>
      </footer>
    </main>
  );
}
