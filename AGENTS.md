# AGENTS.md

Clone da página inicial do TabNews (lista de conteúdos "Relevantes" / "Recentes"), com dados mockados.

## Stack

- Next.js **16.2.12** (App Router, Turbopack), React 19, JavaScript (sem TypeScript)
- Estilos com CSS Modules + variáveis CSS em `app/globals.css` (tema claro/escuro via `data-theme` no `<html>`)
- Node **26.15.1** (LTS), versão exata fixada no `.nvmrc` e em `engines.node` do `package.json`; ao atualizar, mude os dois juntos (Next 16 exige Node >= 20.9). No Ubuntu/WSL precisa do pacote `libatomic1` (`sudo apt install libatomic1`)
- ESLint 9 (flat config, `eslint-config-next/core-web-vitals`) + Prettier 3 — detalhes em "Lint e formatação"
- Husky 9 + lint-staged 17 no `pre-commit` — detalhes em "Hook de pre-commit"
- PostgreSQL **19** local via Docker Compose (`infra/compose.yaml`), driver `pg` — detalhes em "Banco de dados"
- Vitest 5 — testes de integração contra o build de produção; detalhes em "Testes"
- GitHub Actions: `.github/workflows/lint.yml` roda ESLint, Prettier e `npm test` em todo pull request — detalhes em "CI"

## Comandos

```bash
nvm use        # garante o Node 26.15.1
npm run dev    # desenvolvimento
npm run build  # build de produção
npm start      # servir o build
npm run lint          # ESLint (só verifica)
npm run lint:fix      # ESLint corrigindo o que for automático
npm run format        # Prettier formata todos os arquivos
npm run format:check  # Prettier só verifica
npm test              # build + sobe o servidor + Vitest + desliga o servidor
npm run services:up   # sobe o Postgres local (Docker)
npm run services:stop # para o Postgres
npm run services:down # remove o container (o volume com os dados fica)
```

`npm run build` roda `lint` e `format:check` antes do `next build` e **falha** se houver erro de ESLint ou arquivo fora do padrão do Prettier. Antes de concluir uma alteração, rode `npm run format` e `npm run lint`.

## Estrutura

- `app/layout.js` — layout raiz, header e script que aplica o tema salvo
- `app/page.js` — Relevantes (`/`)
- `app/recentes/page.js` — Recentes (`/recentes`)
- `app/[username]/page.js` — conteúdos de um autor (`/devcuriosa`); 404 se não houver
- `app/[username]/[slug]/page.js` — página de um conteúdo (`/devcuriosa/conteudo-1`); 404 se não existir
- `app/api/v1/status/route.js` — `GET /api/v1/status`: data/hora atual + `version`, `max_connections` e `opened_connections` do banco; 503 se o banco não responder
- `app/icon.svg` — favicon
- `components/` — `Header`, `NavLinks` (client), `ThemeToggle` (client), `ContentList`, `Footer`, `ConfettiOnLoad` (client, `react-confetti`)
- `lib/contents.js` — camada de dados: `getContents({ strategy })`, `getContentsByUser(username)`, `getContent(username, slug)` e `getSponsoredContent()`
- `lib/mock-contents.js` — dados mockados (datas relativas ao momento atual)
- `lib/tabnews.js` — `getTotalPublishedContents()`: lê da API pública do TabNews real o total de publicações (cabeçalho `x-pagination-total-rows`)
- `eslint.config.mjs` — config do ESLint (flat config)
- `.prettierrc.json` / `.prettierignore` — config do Prettier (padrões) e arquivos ignorados
- `next.config.js` — liga o log de `fetch` do servidor no terminal do `npm run dev` (`logging.fetches.fullUrl`)
- `.husky/pre-commit` — hook do Git (roda `npx lint-staged`); `.husky/_` é gerado pelo `husky` e ignorado
- `vitest.config.mjs` / `tests/` — config do Vitest, `global-setup.js` (sobe/derruba o `next start`) e os testes
- `lib/database.js` — `query()` (abre uma conexão, consulta e fecha) e `getDatabaseStatus()`
- `infra/compose.yaml` — Postgres 19 (`postgres:19-alpine`) para desenvolvimento
- `.env.development` — variáveis `POSTGRES_*` do ambiente de desenvolvimento (versionado, só valores locais)
- `lib/format.js` — `timeAgo()` e `pluralize()` em pt-BR

## Fluxo de trabalho (GitHub Flow)

- **Nunca** faça commit direto na `main`: toda alteração vai em uma branch própria e entra por pull request.
- Crie a branch sempre a partir da `main` atualizada: `git switch main && git pull --ff-only && git switch -c <tipo>/<descricao>` (ex.: `feat/api-status`, `fix/rodape`, `docs/github-flow`).
- Envie a branch (`git push -u origin <branch>`) e abra o PR contra a `main` (`gh pr create`).
- Só faça o merge com o CI verde, usando merge commit (`gh pr merge --merge`).
- Depois do merge, apague a branch **local e a remota** e atualize a `main`: `gh pr merge --merge --delete-branch` já apaga as duas; se o merge foi feito pelo site, use `git switch main && git pull --ff-only`, `git branch -d <branch>` e `git push origin --delete <branch>`. Limpe as referências antigas com `git fetch --prune`.

## Convenções e decisões

- Os dados vêm **só** de `lib/contents.js`. A integração futura com API deve substituir o corpo dessas funções por `fetch`, sem alterar páginas/componentes.
- Os objetos seguem o formato da API do TabNews: `id`, `title`, `slug`, `owner_username`, `tabcoins`, `children_deep_count`, `published_at`.
- Textos da interface em português (pt-BR). Pluralização no estilo do TabNews: 0 e 1 no singular ("0 comentário").
- Páginas usam `dynamic = "force-dynamic"` para o "há X tempo" ser recalculado a cada requisição.
- Componentes são Server Components por padrão; `"use client"` apenas quando há interação/hook do navegador.
- O rodapé é o **único** ponto que consulta a API real do TabNews (`cache: "no-store"`, a cada acesso, timeout de 5 s). Se ela falhar, mostra uma mensagem em vez de quebrar a página. Fica dentro de `<Suspense>` para não atrasar a lista.
- O confete (`react-confetti`) dispara uma vez no carregamento da página e é removido ao terminar.
- Links de posts e autores na lista usam `prefetch={false}`: as páginas são dinâmicas e pré-carregar dezenas delas sobrecarrega o servidor a cada visita.

## Banco de dados

- Postgres **19** local em Docker: `infra/compose.yaml`, projeto Compose `clone-tabnews-ia` (nome explícito para não colidir com outros projetos que usam `infra/`), container `clone-tabnews-postgres`, volume nomeado montado em `/var/lib/postgresql` (caminho exigido a partir do Postgres 18).
- **Sem `DATABASE_URL`** (desenvolvimento e testes): configuração por variáveis `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`. Localmente vêm do `.env.development` (versionado, sem segredos), lido pelo `next dev`, pelo Compose (`--env-file .env.development` nos scripts `services:*`) e pelo `tests/global-setup.js` (`process.loadEnvFile`, pois o `next start` não lê esse arquivo). Segredos locais vão em `.env*.local` (git-ignorado).
- **Com `DATABASE_URL`** (Vercel, ambientes Preview e Production, banco na Neon): `lib/database.js` usa só a URL (`connectionString`) e ignora as `POSTGRES_*`. Cadastre `DATABASE_URL` no painel da Vercel, um valor por ambiente (Preview e Production apontando para bancos/branches diferentes da Neon). Nunca em arquivo versionado.
- SSL com `DATABASE_URL`: `ssl: true` força SSL mesmo se a URL vier sem `sslmode`; se a URL tiver `sslmode`, o da URL prevalece. O `pg` 8 trata `sslmode=require` como `verify-full` (criptografa e valida o certificado; funciona com a Neon) e emite uma vez por processo um `SECURITY WARNING` avisando que no `pg` 9 `require` passará à semântica do libpq. Para silenciar, use `sslmode=verify-full` na URL.
- O `.env.development` só é lido pelo `next dev`; na Vercel (`NODE_ENV=production`) ele não é carregado.
- `lib/database.js` abre e fecha uma conexão por consulta (sem pool), para não deixar conexões abertas.
- O status lê `version` de `current_setting('server_version')` (string, ex.: `"19.0"`).
- O status conta em `pg_stat_activity` só as conexões do banco atual (`current_database()`, funciona com ou sem `DATABASE_URL`) (inclui a da própria consulta, então é sempre ≥ 1).

## Lint e formatação

Segue a doc do Next.js 16 (`node_modules/next/dist/docs/01-app/03-api-reference/05-config/03-eslint.md`):

- No Next 16 o `next lint` foi **removido** e o `next build` **não roda mais o lint**. Por isso o script `build` chama `npm run lint && npm run format:check` explicitamente.
- `eslint.config.mjs` usa `js/recommended` do `@eslint/js` (regras recomendadas do JavaScript, ex.: `no-unused-vars`, `no-undef`), `eslint-config-next/core-web-vitals` (regras de Next, React e React Hooks) e, por último, `eslint-config-prettier/flat`, que desliga as regras do ESLint que conflitam com o Prettier. O ESLint cuida de qualidade; o Prettier, de formatação.
- `@vitest/eslint-plugin` (oficial do Vitest) com `vitest.configs.recommended`, aplicado só em `tests/**/*.test.js`: barra teste sem `expect`, `test.only`/`test.skip` esquecidos, títulos duplicados, `expect` mal usado etc.
- `vitest/no-restricted-vi-methods` e `vitest/no-mocks-import` em toda a pasta `tests/` barram mocks (`vi.mock`, `vi.fn`, `vi.spyOn`, `vi.stubGlobal` etc.).
- Prettier com as opções padrão (`.prettierrc.json` vazio). `.prettierignore` exclui saídas de build, `package-lock.json` e as pastas de ferramentas de IA (`.agents`, `.claude`).
- Versões fixadas (`--save-exact`); `eslint-config-next` deve ter a **mesma versão** do `next`, e `@eslint/js`, a mesma do `eslint`.
- Regra de destaque: `react-hooks/set-state-in-effect` proíbe `setState` síncrono no corpo de um `useEffect` (só em callbacks de eventos/assinaturas).

## Hook de pre-commit

Segue a doc do Husky 9 (`npx husky init`) e o README do lint-staged:

- O script `prepare` (`husky`) roda no `npm install`/`npm ci` e aponta `core.hooksPath` para `.husky/_`. Não é preciso nenhum passo manual após clonar.
- `.husky/pre-commit` chama `npx lint-staged`, configurado na chave `"lint-staged"` do `package.json`:
  - `*.{js,jsx,mjs,cjs}` → `eslint --fix --max-warnings=0 --no-warn-ignored` e depois `prettier --write` (em sequência, para não haver corrida entre os dois)
  - demais arquivos → `prettier --write --ignore-unknown`
- Só os arquivos em stage são verificados. O que for corrigível (formatação, `--fix`) é corrigido e entra no commit; erro ou **warning** de ESLint, ou arquivo que o Prettier não consegue ler, aborta o commit e o lint-staged restaura o estado original.
- O hook é mais rígido que `npm run lint` (que tolera warnings).
- Pular em caso excepcional: `git commit --no-verify` (ou `HUSKY=0`). Em CI/produção use `HUSKY=0`.
- Clientes Git de interface gráfica não carregam o nvm; se o hook falhar com `command not found`, carregue o nvm em `~/.config/husky/init.sh` (ver doc do Husky).

## Testes

- `npm test` = `npm run build && vitest run` (o build inclui lint e format:check).
- **Mocks são proibidos nos testes**: eles rodam contra o servidor e o banco reais. O ESLint bloqueia (ver "Lint e formatação").
- `expect.requireAssertions` ligado no `vitest.config.mjs`: teste que termina sem executar nenhum `expect` falha, mesmo que o código contenha um.
- `tests/global-setup.js` sobe `next start` na porta **3100** (ou `TEST_PORT`), para não colidir com um servidor na 3000; espera responder (até 30 s), passa a URL aos testes via `provide`/`inject` e, no teardown, mata o grupo de processos (`detached: true` + `process.kill(-pid)`), passando ou falhando.
- `tests/pages.test.js`: home retorna 200 e contém "tabnews" (sem diferenciar maiúsculas); rota inexistente retorna 404.
- `tests/status.test.js`: `/api/v1/status` retorna 200, `updated_at` em ISO 8601 e conexões coerentes. **Precisa do Postgres no ar** (`npm run services:up`).

## CI

- `.github/workflows/lint.yml` (workflow "CI") roda em `pull_request`. Job `lint`: `actions/checkout@v7` + `actions/setup-node@v7` (Node do `.nvmrc`, cache do npm), `npm ci`, depois `npm run lint` e `npm run format:check`.
- Job `test`, em paralelo ao de lint: mesmo setup e `npm test` (build + Vitest contra o `next start`). Sobe um service container `postgres:19-alpine` (com health check) com as mesmas credenciais do `.env.development`, que o app lê via `tests/global-setup.js`.
- O passo do Prettier roda mesmo se o ESLint falhar, para mostrar os dois problemas de uma vez.
- `HUSKY=0` no job, para o `prepare` não instalar hooks no runner.
- Push novo no mesmo PR cancela a execução anterior (`concurrency`).
