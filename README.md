# Devora

App particular para organizar e ler livros. O briefing completo está em [DEVORA.md](DEVORA.md) e as referências visuais em `telas/`.

## Rodar

1. `npm install`
2. Copie `.env.example` para `.env.local` e preencha a URL e a chave publicável do Supabase.
3. `npm run dev` e abra http://localhost:3000. Os componentes ficam em `/componentes`, só em desenvolvimento.

## Testar

| Comando | O que confere |
|---|---|
| `npm run lint` e `npm run tipos` | Código e tipos |
| `npm test` | Regras puras e isolamento, em um Postgres local |
| `npm run test:real` | Isolamento no Supabase de verdade |
| `npm run test:e2e` | Telas em celular, tablet e laptop |

Alguns testes de tela abrem `/componentes`, que só existe com `npm run dev`. Os dois últimos precisam das contas de teste (`E2E_*`) no `.env.local`.

Para testar em um servidor já ligado: `E2E_URL=http://localhost:3000 npm run test:e2e`. O Supabase limita logins por minuto; não rode duas baterias de tela ao mesmo tempo.

## Publicar

O projeto `devora-app` na Vercel já tem as duas variáveis `NEXT_PUBLIC_*`, e `vercel.json` fixa a região em São Paulo, perto do banco. As variáveis `E2E_*` nunca vão para lá.

## Velocidade

`npm run dev` compila cada tela na primeira visita e é mais lento que o app publicado. Para sentir a velocidade real: `npm run build` e `npm start`.

## Banco

As migrações ficam em `supabase/migrations`. O cadastro é público: no painel do Supabase, deixe "Allow new users to sign up" ligado e "Confirm email" desligado para a pessoa entrar direto. Contas de teste ficam com `membros.oculto = true` e não aparecem na comunidade.
