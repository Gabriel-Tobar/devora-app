# Devora: briefing do sistema

Documento para o Claude Code construir o app. Leia inteiro antes de começar. As imagens da pasta `telas/` são a referência de visual e de textos. A lista está na seção 12.

## 1. O que é

App web particular para organizar e ler livros. Cada pessoa envia os próprios arquivos, organiza em pastas, lê dentro do app, grifa, anota e recebe uma dica de leitura por dia.

- **Usuários:** qualquer pessoa pode criar conta (decisão do Gabriel em 29/12/2026). Cada uma com login, estante, progresso, grifos e dicas próprios.
- **Aparelhos:** celular, tablet e laptop, instalável como PWA.
- **Idioma:** português do Brasil.

**Não é:** loja nem catálogo. Tem uma **Comunidade** para conversar sobre livros, que nunca compartilha arquivos. O app não hospeda nem oferece livros. Só indica o caminho legal: domínio público ou loja oficial. Arquivos nunca são compartilhados entre contas. Livro com DRM não abre, e o app não tenta remover a proteção.

## 2. Decisões em aberto

Use o padrão da tabela e siga em frente. Deixe fácil de trocar.

| Tema | Padrão por enquanto |
|---|---|
| Quarta aba do menu | **Comunidade** (decidido em 29/12/2026, no lugar de Trechos) |
| Fonte da interface | **Poppins**, a confirmar |
| Logo | Definida: o nome DEVORA escrito, com mordidas no V e no O. Componente `Logo` |
| Aparelhos para notificação | Não informado. Preparar para iPhone e Android |
| Horário da dica diária | 9h, fuso `America/Sao_Paulo` |

## 3. Stack

- **Next.js** (App Router) com **TypeScript**
- **Supabase:** Postgres, Auth e Storage
- **Vercel:** deploy e tarefa agendada
- **Leitor:** avaliar `foliate-js` para EPUB, MOBI, AZW3, FB2 e CBZ, e `pdf.js` para PDF. TXT com leitor próprio
- **Dicas:** um modelo de IA para sugerir e a Google Books API para conferir se o livro existe, com Open Library como reserva
- **Notificações:** Web Push com service worker

Antes de instalar, confira a documentação atual, a licença e o estado de manutenção de cada biblioteca. Confira também os limites de Storage e de tarefas agendadas do plano em uso.

## 4. Visual

### Cores: somente estas

| Token | Valor | Uso |
|---|---|---|
| `--o` | `#FF5A1F` | Laranja, cor principal |
| `--k` | `#141414` | Preto, texto e blocos escuros |
| `--w` | `#F6F5F2` | Off-white, fundo do app |
| branco | `#FFFFFF` | Cartões e menu |
| `--s` | `#5E5B57` | Texto secundário |
| `--l` | `#DEDBD5` | Linhas, trilhos e botão desativado |

- Sobre laranja, texto e destaque são **brancos** (decisão do Gabriel em 29/12/2026). O contraste é de cerca de 3:1, então usar peso 500 ou mais e evitar letra pequena.
- As únicas outras cores do app vêm das capas dos livros e das cores que a pessoa escolher no leitor.
- Grifos: laranja `#FF9A6E`, amarelo `#FFE066`, verde `#A8E6A1`, azul `#9FD3FF` e rosa `#FFB3D1`. Pêssego `#FFD9C7` e cinza `#D2CEC7` só continuam valendo em grifos antigos.

### Tipografia
- **Poppins** na interface: 600 em títulos, 500 e 400 no resto.
- **Literata** no texto dos livros e nos trechos.

### Botões
- Formato de pílula, altura mínima de 48 px (44 px nos secundários).
- **Ao passar o mouse, tocar ou ficar ativo, o botão enche com bolhas**: elas sobem de baixo em tempos diferentes, crescem e se juntam, de forma suave. Nada de linha reta subindo. O código está em `src/app/globals.css`, na classe `.bt`.

| Variante | Fundo | Texto | Enche de | Texto cheio |
|---|---|---|---|---|
| Principal | laranja | branco | branco, com borda laranja | preto |
| Claro (sobre laranja) | branco | preto | pêssego `#FFD9C7` | preto |
| Contorno | transparente, borda laranja | preto | laranja | branco |
| Neutro | branco | preto | laranja | branco |
| Ícone redondo | branco | preto | laranja | branco |
| Texto | transparente | preto | laranja | branco |

- A tabela vale para o mouse. **No toque**, as bolhas usam um tom do próprio fundo (laranja mais escuro sobre laranja, pêssego sobre branco) e a cor da letra não muda. O item ativo troca fundo e letra no mesmo instante. Assim nunca fica preto no laranja nem branco no branco.
- A cor de preenchimento nunca pode ser igual à do fundo atrás do botão.
- Respeitar `prefers-reduced-motion`.

### Menu
- Celular e tablet: cinco **círculos perfeitos** de 52 px, só com ícone, com espaço entre eles. O ativo fica laranja e um nunca encosta no outro.
- Ordem: Hoje, Estante, Adicionar, Comunidade, Classificação. O Perfil não fica no menu: abre pela foto, no alto à direita no celular e no tablet, e embaixo de Configurações no laptop.
- Celular e tablet: barra branca arredondada, flutuando embaixo. Laptop: barra lateral **aberta**, com a logo no topo, ícone e nome de cada tela e, embaixo, Configurações e a conta.
- Todo botão só com ícone precisa de `aria-label`.
- O menu some em Login, Carregamento, Editar e Leitura.

### Mordida
A mordida é a marca do app. Aparece na **logo, na abertura, no login, no carregamento e na ponta da barra de progresso**. **Nunca nas capas dos livros.**

Os traços da logo ficam em `src/componentes/logo-tracos.ts`. O ícone do app e da aba é um **D** de traço médio com duas mordidas grandes no canto de cima, branco sobre laranja (`src/app/icon.svg`). O título da aba é sempre só **DEVORA**.

### Cor da capa conforme a leitura
Na estante, nas pastas e na fila, a capa tem duas camadas: uma cinza e outra colorida por cima, recortada de baixo para cima na porcentagem lida: `clip-path: inset(calc(100% - var(--lido)) 0 0 0)`.

- Na fila: toda cinza
- Devorando: a cor sobe conforme o progresso
- Devorado: capa normal, toda colorida

Na tela Hoje (livro atual e dica) e nos detalhes do livro, a capa aparece sempre normal.

## 5. Telas

**Login.** Fundo branco, cartão no meio da tela e manchas laranja desfocadas que seguem o mouse. No toque, elas passeiam sozinhas. E-mail, senha, Entrar, "Criar conta", "Esqueci minha senha" e "Ler termos do site". **Criar conta** pede nome, e-mail e senha, sem repetir (há um botão para mostrar a senha), e entra direto no app. Para entrar direto, "Confirm email" precisa estar desligado no Supabase; ligado, a tela pede para abrir o link do e-mail.

**Termos.** `/termos` abre sem login: logo em cima, fundo claro e perguntas e respostas sobre uso, privacidade e dados. Ao mudar o que o app guarda ou mostra, atualizar o texto e a data.

**Abertura.** Só a logo, em massa laranja: os pedaços se juntam, viram as letras e levam as mordidas do V e do O. Dura 3,3 s, aparece uma vez por sessão, e um toque pula. Não aparece com movimento reduzido.

**Carregamento.** A mesma massa em ciclo contínuo: uma onda derrete e remonta as letras. Dura só o tempo de carregar os dados, sem espera artificial. Sem barra, porque não há porcentagem real para mostrar.

Ao abrir um livro que demora, a mesma massa aparece no leitor.

As duas saem de `public/massa.js`. Os vídeos ficam em `motion/` e são refeitos com `node motion/gerar.mjs`.

**Erros.** Desenhos feitos com os traços da logo, título curto, uma frase e dois botões (`src/componentes/TelaErro.tsx`): página que não existe (404 com o O mordido), livro ou pasta que não está na estante, e falha (letras da logo tombadas). Dentro do app, o menu continua na tela. Sem internet, um aviso aparece no topo.

**Hoje**
- Cartão laranja com o livro em leitura: capa, título, página atual, progresso e "Continuar lendo". Sem saudação com o nome da pessoa.
- Sem livro em leitura: "Qual vai ser o próximo?" com botão para adicionar um livro ou, se houver fila, ir para a estante. O cartão tem uma **estante desenhada** (`src/componentes/Prateleira.tsx`): com fila, até três capas de verdade ficam de frente e abrem ao tocar; sem fila, sobra um lugar vago tracejado.
- **Painel:** cartão do Mordômetro (elo, XP e quanto falta) ao lado dos números (na estante, devorando, devorados, páginas lidas).
- **Na comunidade:** até quatro conversas, começando por quem marcou a pessoa ou comentou no que ela publicou.
- Primeiros passos e últimas anotações. Quem completa os quatro passos não vê mais a lista (`profiles.verificado_em`).
- Cartão **Próxima mordida** com a dica (seção 7).
- **Na fila:** capas dos livros com esse status.

**Topo no celular e no tablet.** Logo, engrenagem de Configurações e a foto, que abre o Perfil, em todas as seções, menos no leitor. **Configurações** tem o cartão **Devora como app** (instalar ou ver como instalar) e termina com os direitos autorais e "Created by Gabriel Tobar".

**Estante**
- Abre mostrando **pastas**, não livros. Cada pasta mostra até três capas, nome e quantidade.
- Pastas fixas: **Todos os livros** (os que têm arquivo) e **Quero ler** (os que ainda não têm).
- "Nova pasta" pede o nome e, ao criar, **já entra na pasta**.
- "Editar pastas" renomeia e apaga qualquer pasta, inclusive as fixas, e tem "Apagar todas". Os livros continuam na estante. Pasta fixa apagada pode ser trazida de volta.
- Pasta vazia mostra um aviso e o botão Adicionar livro.

**Arrastar para pastas.** Com o mouse, é só arrastar o livro. No toque, segurar 350 ms pega o livro e mexer antes disso rola a tela. Uma bandeja com as pastas sobe do rodapé, os cartões de pasta também recebem, e dá para desfazer. Dentro de uma pasta, a bandeja tem "Tirar da pasta". Pelo teclado, usar o campo Pasta em Editar livro.

**Três pontos em cada livro.** Com o mouse, aparecem ao passar por cima; no toque, ficam sempre à mostra. Editar, Mudar de pasta, Favoritar, Falar na comunidade e Excluir. Excluir pede confirmação e dá para desfazer.

**Dentro da pasta.** Capas em grade, com o status embaixo, e um botão + que já adiciona naquela pasta.

**Adicionar**
- Entrada **somente por arquivo**. Não há opção de link.
- Formatos: EPUB, PDF, MOBI, AZW3, FB2, CBZ e TXT.
- Passo a passo separado para celular ou tablet e para computador.
- **Ainda não tem o arquivo?** A pessoa escreve o título e abre um dos lugares da lista (`src/lib/dicas/fontes.ts`): Project Gutenberg, Wikisource, Domínio Público, SciELO Livros, BibliON (empréstimo) e Google Play Livros (compra). Se o título estiver na nossa lista de domínio público, aparece o link direto para baixar. Só entram lugares legais, nunca site de cópia pirata.
- Depois de escolher o arquivo, vai **direto para Conferir livro**.

**Conferir livro / Editar livro**
- Capa, título, autor, gênero e páginas já vêm preenchidos com o que houver no arquivo.
- **Salvar só libera com capa, título, autor, gênero e número de páginas maior que zero.** Mostrar o que falta, por exemplo: "Falta: autor, gênero."
- Status e pasta têm valor padrão. **Etiquetas são opcionais**: já vêm prontas (Devorar, Devorados, Reler, Emprestado), as que a pessoa cria ficam salvas, e basta tocar para usar.
- Não há escolha de cor de capa. Sem imagem, o app monta a capa laranja com título e autor.
- Listas de escolha usam o componente `Selecao`, nunca a lista do navegador.
- Dá para mudar tudo, menos o conteúdo do livro.

**Livro.** Capa, dados, progresso, "Ler agora", "Já terminei" ou "Ler de novo", nota de 1 a 5, anotações com número da página, coração para favoritar e botão de três pontinhos para editar.

**Comunidade.** "Além de devorar, nós compartilhamos." Publicações de até 500 letras, com curtidas e comentários.
- Dá para juntar uma imagem, um link, um grifo e um livro: um da estante, a estante toda ou outro livro ou assunto, escrito na hora.
- **@** marca alguém. O @ sai do nome ao criar a conta e não muda depois.
- Nos três pontos do que é seu: Ver desempenho, Editar (texto, livro, imagem e link), Deixar só para mim e Excluir. Vale também para comentários, menos o desempenho.
- **Desempenho:** visualizações (pessoas diferentes), quantas vezes apareceu na tela, aberturas da conversa, curtidas, comentários e um destaque. Só quem publicou vê, e só os totais: nunca quem viu. As visitas de quem publicou não contam.
- Uma publicação privada esconde os comentários dela.
- **Busca** acha pessoas e publicações, sem ligar para acento. Embaixo, **Perfis sugeridos** mostra todo mundo: desliza de lado no celular e no tablet, fica fixo ao lado no computador.
- Cada perfil tem foto, nome, @, elo, bio, **total de livros devorados**, favoritos, selos e publicações. A bio só é escrita em Perfil. E-mail, arquivos e o resto da estante nunca aparecem.

**Favoritos.** O coração na tela do livro e o item nos três pontos da estante marcam o livro (`books.favorito_em`). Título, autor e capa dos favoritos ficam públicos no perfil, e o app avisa isso ao favoritar. Favorito excluído ou tirado some na hora.

**Mordômetro.** A etiqueta com o elo aparece nas publicações, nos perfis, no Perfil e em Hoje, e muda de cor com o elo. Tocar nela abre, na mesma tela, o progresso, como ganhar pontos, todos os elos, o botão "Ver classificação" e o de ligar e desligar o som.

| O que dá XP | XP | Limite |
|---|---|---|
| Devorar um livro | 50 | "Já li" em uma dica não conta |
| Reler um livro | 50 | pelo botão "Ler de novo"; o mesmo título e autor volta a contar depois de 7 dias |
| Entrar na Devora | 25 | uma vez por dia (São Paulo), só de abrir |
| Publicar na comunidade | 5 | até 5 por dia; comentário, publicação privada ou excluída não contam |

| Elo | XP | Livros |
|---|---|---|
| Bronze | 0 | 0 |
| Prata | 100 | 2 |
| Ouro | 300 | 6 |
| Platina | 600 | 12 |
| Diamante | 1000 | 20 |
| Devorador | 1500 | 30 |

Tirar o livro de Devorado sem ser por "Ler de novo" tira os pontos daquela leitura; excluir o livro, não. Quem conta é o banco (`ganhos`), nunca a tela. Nomes, valores e cores ficam em `src/lib/elos.ts`.

**Classificação.** Todo mundo da Devora por XP, público para quem tem conta. Duas abas: **Geral** e o **elo da pessoa**. No alto, o lugar dela nas duas; depois, pódio e lista, cada linha abre o perfil. Quem empata divide o lugar. Atualiza ao recarregar ou no botão de atualizar.

**Selos.** Ficam no perfil: coloridos os que a pessoa ganhou, cinza os que faltam (só ela vê os que faltam e o andamento). Tocar em um abre o que ele pede.

| Selo | Como ganhar |
|---|---|
| Mesa Posta | completar os primeiros passos |
| Primeira Mordida | devorar um livro |
| Boca Cheia | devorar 5 livros |
| Cardápio Variado | devorar 3 gêneros diferentes |
| Bis | reler pelo botão "Ler de novo" |
| Fome de Todo Dia | abrir a Devora 7 dias seguidos |
| Coruja | virar uma página entre 0h e 5h |
| Caneta Solta | 25 grifos |
| Língua Solta | 10 publicações, até 5 por dia |
| Caiu no Gosto | 5 curtidas em uma publicação |

- Nomes, textos e desenhos ficam em `src/lib/selos.ts`. Quem entrega é o banco (`private.medir_selos`), nunca a tela.
- Corrigir em até um dia o que deu o selo (desmarcar "Já terminei", apagar a publicação) tira o selo. Depois disso, ele não sai mais.

**Eventos.** Selos que só dá para ganhar em certas datas (horário de São Paulo). Hoje mostra o evento que está valendo ou que começa em até três dias. Já marcados: Virada de Página (31/12 a 02/01, virar uma página no leitor), Dia do Leitor (07/01, publicar), Maratona de Verão (10 a 31/01, devorar 2 livros) e Semana do Livro (19 a 25/04, devorar 1 livro). **Evento novo é só uma linha** na tabela `eventos`, sem mexer no código: `acao` é `ler`, `devorar` ou `publicar`, `meta` é quantas vezes e `icone` é um nome de `Icones.tsx`.

**Esfomeado.** Selo dourado com um pato, só de quem fundou a Devora (`membros.fundador`, ligado à mão no banco). Não aparece na lista de selos. Fica ao lado do elo nas publicações, na classificação e nos perfis, e ao tocar diz: "É um selo dado apenas para quem fundou a Devora."

**Avisos.** Aparecem no canto de baixo, à direita, nunca no meio (`src/componentes/Recados.tsx`). XP novo ganha um cartão próprio, em que a medalha é mordida e a barra anda; tocar nele abre o Mordômetro. Subir de elo tem animação e som maiores. Selo novo também ganha cartão e som, depois do cartão de XP, e só uma vez (`selos.visto`). O som é feito na hora pelo navegador (`src/lib/som.ts`), sem arquivo, e só sai depois do primeiro toque na página, por regra dos navegadores.

**Grifos e anotações.** Ficam na página de cada livro, com Remover (pede confirmação; ao remover um grifo, as anotações dele continuam) e Compartilhar, que leva o grifo para a Comunidade.

**Configurações.** Ajustes de leitura com prévia (Noite, tamanho, fundo e letra), atalho para foto e nome, "Sair de todos os aparelhos" e **Achou um problema?**, que abre o WhatsApp do Gabriel com a mensagem começada. O número fica na variável `WHATSAPP_CONTATO`, fora do código, que é público. Sem a variável, o cartão não aparece.

**Perfil.** Foto (trocar ou tirar), nome, bio (até 280 letras), e-mail, total de livros devorados, favoritos, selos com o que falta para cada um e "Sair da conta". Sem telefone e sem troca de senha.

## 6. Leitura

- **Tocar na página** esconde tudo e deixa só o texto. Tocar de novo traz a barra de cima e a de baixo.
- Em cima: voltar, título, lua, lápis e três pontinhos. Embaixo: só a barra de progresso e a página.
- **Arrastar para a esquerda** avança a página. **Para a direita**, volta. A página acompanha o dedo. No laptop, há também setas nas laterais.
- **Segurar uma frase** abre o painel de grifo, com cinco cores, Anotar e Tirar grifo, e ajuste do início e do fim, palavra por palavra. Funciona em EPUB e em PDF com texto.
- **Segurar e arrastar** estica o grifo, palavra por palavra, já pintado na última cor usada. O painel só abre ao soltar e fica do lado oposto da frase. A cor entra na hora, antes de o servidor responder. As caixas coloridas são nossas (`motores.ts`): a CSS Highlight API não aparece no Safari com `user-select: none`. No PDF, cada caixa leva uma cópia tingida da página, sem `mix-blend-mode`, para a palavra nunca sumir embaixo da cor. No toque, um balão acima do dedo repete as palavras cobertas.
- **Dois dedos** aproximam: no PDF, até 500%, com o ponto entre os dedos parado; no EPUB, mudam o tamanho da letra e o texto se reorganiza.
- **Três pontinhos:** tamanho do texto, cor do fundo e cor da letra, com opções prontas e cor livre. Guardar a preferência por pessoa.
- **Lua (Noite):** um toque troca a página para fundo `#17110B` e letra `#E2C49A`, cores quentes para ler no escuro, e o resto da tela acompanha. No PDF, a página é invertida e fica menos clara. Tocar de novo volta para as cores de antes. Escolher uma cor de fundo ou de letra desliga a Noite. Fica guardada com as preferências.
- **Lápis:** anotação rápida, que vai para as anotações do livro com a página atual.
- Funciona em pé e deitado. Com a tela deitada, o texto usa duas colunas.
- Toque, arrasto e toque longo não podem se confundir. Valores já testados: 8 px de movimento cancela o toque longo, 60 px vira a página e o toque longo dispara em 450 ms.

**Limites por formato**
- PDF: cor da letra e tamanho do texto não mudam, só o zoom. Grifo só quando há texto na página; em página escaneada, o app avisa que é uma imagem.
- CBZ: as páginas são imagens, então não há grifo nem ajuste de letra. Anotação funciona.
- Nesses casos, esconder os controles que não se aplicam.

**Linha de leitura.** No máximo cerca de 66 letras por linha, mesmo em tela larga. Deitado, o texto vira duas colunas.

**Tempo.** O cartão do livro em leitura mostra quanto falta, em estimativa por páginas.

**Progresso.** Guardar a posição exata, não só a página, porque em EPUB a página muda com o tamanho da letra. No código é `capítulo:letra` (`src/lib/leitura/conta.ts`). Usar CFI ou equivalente em EPUB e o número da página em PDF e CBZ. Ao abrir um livro da fila, o status muda para Devorando. Só "Já terminei" ou a edição do status marca como Devorado.

**App instalado.** O manifesto e `public/sw.js` deixam instalar no celular e no computador. O service worker guarda só arquivos públicos do app e a tela `sem-internet.html`; páginas, livros e dados da pessoa não ficam nele. Ler sem internet continua para a etapa 7.

## 7. Próxima mordida (dica diária)

- **Como está hoje:** a tela Hoje mostra um livro com gênero, tema, minirresumo e motivo, vindo de uma lista própria em `src/lib/dicas/catalogo.ts`. A escolha (`escolha.ts`) só indica livros **dos gêneros que a pessoa tem na estante** (com a estante vazia, vale qualquer um) e pesa as notas e as respostas. A capa é a **oficial**, do Open Library, e passa pelo nosso servidor; se falhar, entra a capa pronta. Ao tocar em "Quero ler" ou "Já li", uma cópia vai para o balde da pessoa. Quando acabam os livros daqueles gêneros, vêm favoritos de outros. A lista só tem livro famoso, com nota de pelo menos 3,9 de 5 entre leitores da Open Library (clássicos sem votos suficientes entram sem mostrar nota). Ainda sem IA, sem Google Books e sem notificação: isso é a etapa 6.
- Ao lado aparecem a **Dica do dia** (sobre leitura) e, quando há grifos, **Para relembrar** (um grifo da própria pessoa por dia).
- Uma dica por dia, **todos os dias**, mesmo com um livro em andamento. Chega por notificação e aparece na tela Hoje.
- Baseada no que a pessoa está lendo, no que terminou, nas notas e nas respostas anteriores.
- Os três botões **sempre passam para a próxima dica**:

| Botão | Efeito |
|---|---|
| Quero ler | Cria o livro sem arquivo, com status Na fila. Aparece em Quero ler e na fila |
| Já li | Cria o livro como Devorado, com a capa toda colorida |
| Não curti | Descarta e mostra outra dica no mesmo assunto |

- Mostrar título, autor, capa e uma frase com o motivo.
- Conferir cada sugestão na Google Books antes de mostrar. Nunca sugerir livro inexistente, já descartado ou que já está na estante.
- Gerar as dicas em lote no servidor, para o botão responder na hora e não chamar a IA a cada toque.
- **Ler agora** guarda o livro na estante e abre a tela dele com **Baixar livro** (decisão do Gabriel em 29/12/2026). O link é sempre legal: Project Gutenberg, de graça e em português, para domínio público; Google Play Livros para os demais. Nunca apontar para cópia pirata.

Um livro criado por dica não tem arquivo, então pode ser salvo sem número de páginas. Na tela dele, trocar "Ler agora" por "Adicionar arquivo", que completa o **mesmo** registro em vez de criar outro.

## 8. Banco de dados

Todas as tabelas com `id`, `user_id` e `created_at`, salvo indicação.

| Tabela | Campos |
|---|---|
| `profiles` | `id` (igual ao de `auth.users`), nome, foto_path, preferencias_leitor (jsonb), pastas_fixas (jsonb), verificado_em, bio |
| `membros` | o que os outros veem do perfil (nome, bio, foto_path, arroba, xp), escrito só por gatilho. `oculto` tira a pessoa da comunidade e `fundador` dá o selo Esfomeado |
| `ganhos` | uma linha por ganho de XP (user_id, tipo `livro`, `releitura`, `dia` ou `post`, chave, alvo, pontos). Só o banco escreve; `membros.xp` é a soma |
| `selos` | selo ganho por pessoa (user_id, selo, visto). Só o banco escreve; a pessoa só muda `visto` |
| `eventos` | nome, como, acao, meta, de, ate, icone. Todos com conta leem; só o painel do Supabase escreve |
| `vistas` | quem viu cada publicação, para contar o desempenho. Ninguém lê direto: `desempenho()` devolve só os totais, e só para quem publicou |
| `posts` | texto, trecho, cópia de título, autor e capa do livro, imagem_path, link, privado, editado_em, resposta_a |
| `curtidas` | post_id, user_id |
| `folders` | nome |
| `books` | folder_id (nulo), titulo, autor, genero, paginas (nulo), status, pagina_atual, posicao, progresso (0 a 100), nota (1 a 5, nulo), etiquetas (text[]), capa_path, capa_modelo, arquivo_path (nulo), formato, iniciado_em, concluido_em, relendo, favorito_em, apagado_em |
| `highlights` | book_id, texto, cor, posicao, pagina |
| `notes` | book_id, highlight_id (nulo), texto, pagina |
| `recommendations` | titulo, autor, motivo, capa_url, google_books_id, resposta (`quero`, `ja_li`, `nao_curti` ou nulo), respondida_em |
| `push_subscriptions` | endpoint (único), chaves |

- `status`: `fila`, `devorando`, `devorado`, `larguei`.
- "Todos os livros" e "Quero ler" são filtros por `arquivo_path`, não linhas em `folders`. O nome e se estão ocultas ficam em `profiles.pastas_fixas` (jsonb).
- Apagar uma pasta não apaga os livros: `folder_id` vira nulo.
- Excluir um livro pede confirmação e só marca `apagado_em`, para dar para desfazer. Uma hora depois, no próximo acesso, `listarLivros` apaga a linha, os grifos, as anotações e os arquivos. Toda leitura de `books` precisa ignorar os marcados.

## 9. Segurança

- **RLS ligada em todas as tabelas**, com leitura e escrita só quando `user_id = auth.uid()`. Conferir também que `folder_id` e `book_id` são da mesma pessoa.
- Buckets **privados** para livros, capas, fotos e imagens das publicações, com caminho `{user_id}/...` e política pelo primeiro trecho do caminho. Acesso por URL assinada de curta duração.
- Cadastro público **ligado** (decisão do Gabriel em 29/12/2026).
- Publicação privada, com comentários, curtidas e imagem, só aparece para quem publicou: a regra está no banco (`private.pode_ver`), não na tela.
- Do livro favorito, os outros recebem só título, autor e capa, pela função `favoritos()`. A tabela `books` continua fechada, e a capa só abre enquanto o livro for favorito (`private.capa_favorita`).
- Link de publicação só com http ou https, e abre fora com `noopener noreferrer nofollow`.
- Chave de serviço, chave da IA e chave privada de push só no servidor, nunca no código nem no navegador.
- EPUB é conteúdo não confiável: bloquear scripts e recursos externos dentro do livro. O leitor remonta o texto só com marcações permitidas e sem atributos (`src/lib/leitura/epub.ts`).
- Validar tipo e tamanho do arquivo. Enviar direto do navegador para o Storage, sem passar pela função da Vercel.
- Proteger a rota da tarefa agendada com segredo.

## 10. Notificações

- Pedir permissão só depois de um toque da pessoa, nunca ao abrir o app.
- No iPhone e no iPad, só funciona com o app instalado na tela de início. Explicar isso na própria tela.
- Tocar na notificação abre a tela Hoje.
- Remover inscrições expiradas.

## 11. Ordem de construção

Faça uma etapa por vez. Ao terminar cada uma, rode os testes, mostre o resultado e espere o ok.

1. **Base:** projeto, tokens, componentes (`Botao`, `Capa`, `Barra`, `Menu`, `Logo`), banco com RLS, login e carregamento. *Pronto quando* as duas contas entram e uma não enxerga nada da outra.
2. **Estante:** pastas, adicionar arquivo, leitura dos dados do EPUB e do PDF, conferir, editar e tela do livro. *Pronto quando* um EPUB entra com capa, título e autor, e Salvar bloqueia com campo faltando.
3. **Leitor EPUB e PDF:** gestos, modo limpo, ajustes e progresso salvo. *Pronto quando* a pessoa para no celular e continua no laptop no mesmo ponto.
4. **Grifos, anotações e Trechos.** *Pronto quando* o grifo continua no lugar certo depois de mudar o tamanho da letra.
5. **Outros formatos:** MOBI, AZW3, FB2, CBZ e TXT.
6. **Dicas diárias e notificações.** *Pronto quando* os três botões funcionam como na seção 7 e a notificação chega no horário.
7. **PWA e acabamento:** instalação, estados de erro, acessibilidade e teste em celular, tablet e laptop.

**Testes que não podem faltar:** isolamento entre as duas contas, validação do formulário, leitura de EPUB, conta do progresso e efeito dos três botões da dica.

## 12. Imagens de referência (pasta `telas/`)

| Imagem | O que mostra |
|---|---|
| `01-login`, `19-laptop-login` | Login no celular e no laptop |
| `02-carregamento` | Carregamento |
| `03-hoje`, `20-laptop-hoje` | Tela Hoje no celular e no laptop |
| `04-estante-pastas`, `18-tablet-estante`, `21-laptop-estante` | Estante em pastas, nos três tamanhos |
| `05-estante-nova-pasta` | Criar pasta |
| `06-dentro-da-pasta` | Livros com a cor subindo conforme a leitura |
| `07-adicionar` | Adicionar por arquivo |
| `08-conferir-livro` | Conferir ou editar, com Salvar bloqueado porque falta o autor |
| `09-livro` | Detalhes do livro |
| `10-leitura` | Leitura com as barras visíveis |
| `11-leitura-limpa` | Leitura depois de um toque, só com o texto |
| `12-leitura-ajustes` | Painel dos três pontinhos |
| `13-leitura-grifar` | Painel ao segurar uma frase |
| `14-leitura-anotacao` | Painel do lápis |
| `15-leitura-deitado`, `22-laptop-leitura` | Leitura em duas colunas |
| `16-trechos` | Grifos e anotações de todos os livros |
| `17-perfil` | Perfil |

- As imagens estão no dobro da resolução. Celular: 390 px de largura (deitado, 844 x 390). Tablet: 820 x 1180. Laptop: 1440 x 900.
- `03`, `07`, `08`, `09` e `16` estão mais altas que a tela real, para mostrar o conteúdo que aparece ao rolar.
- Os livros e as anotações são exemplos. Não levar para o banco real.
- Se uma imagem e este documento divergirem, vale este documento. As imagens são anteriores às mudanças de visual de 29/12/2026 (logo, branco sobre laranja, bolhas, menu do laptop e login).
