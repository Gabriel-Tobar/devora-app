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

Os dois últimos precisam das contas de teste (`E2E_*`) no `.env.local`.

## Banco

As migrações ficam em `supabase/migrations`. O cadastro público deve ficar desligado no painel do Supabase.
