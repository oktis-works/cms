> [!WARNING]
> **⚠️ This repository has been deprecated and is no longer maintained.**
> The OkCMS project has moved to **[oktis-works/okcms](https://github.com/oktis-works/okcms)**.
> Please use the new repository for the latest code, issues, pull requests, and releases.

> 📄 **Português (Brasil)** · [English](./README.md)

# OkCMS v3.1.11

Hybrid, modular, API-first, extensible CMS com plataforma de temas isolada em Solid, backend Node.js/TypeScript, PostgreSQL, implantações Docker imutáveis, sistemas de extensão de plugins e temas, e multi-tenancy. Temas públicos são projetos isolados em Solid compilados com `okcms theme:build` e conectados ao host apenas através do `ThemeSdkBridge`.

## Documentação

| Público | Guia |
|---|---|
| **Operador** (hospeda uma instalação) | [Operator Guide](./docs/operator-guide.pt-BR.md) — pré-requisitos, CLI completa, config, update, backup |
| **Operador** (deploy em Docker) | [Docker Deploy](./docs/docker-deploy.pt-BR.md) — targets de deploy, imagem única, lanes blue/green, rollback, segurança |
| Mantenedor (contribui com o código) | [Maintainer Guide](./docs/maintainer-guide.pt-BR.md) — dev local, qualidade, publicação npm/Docker |
| Desenvolvedor de extensões | [Plugin Development](./docs/plugin-development.pt-BR.md) · [Theme Development](./docs/theme-development.pt-BR.md) |
| Referência de comandos CLI | [CLI Reference](./docs/cli-reference.pt-BR.md) — todos os comandos, opções e flags |

---

## CLI `okcms`

A CLI é a **única** superfície de operação do sistema: cria o projeto, sobe os apps, migra o banco, configura o `.env`, instala extensões e faz deploy. Ela é zero-dependências (sem lib de prompt), roda em **Node 22.23+ ou Bun 1.4.4+** e nunca executa dentro de um container — deploy e configuração são sempre a partir do host.

### Instalação

```bash
# global (instala o wrapper `create-okcms`, dono dos bins okcms/create-okcms)
npm install -g create-okcms      # ou: bun add -g create-okcms

# criar um projeto sem instalação global
npx create-okcms@latest meu-site
# ou: bunx create-okcms@latest meu-site

# num projeto scaffoldado, a CLI fica disponível como `okcms`
okcms doctor
```

### Uso local do projeto (recomendado)

```bash
# 1. Crie um novo projeto
npx create-okcms@latest meu-site
cd meu-site

# 2. Configure o ambiente (ajuste .env — DB_PASSWORD, AUTH_COOKIE_DOMAIN, etc.)

$EDITOR .env

# JWT_KEYS é gerado pelo `okcms init`/`okcms dev` quando vazio.
# Em produção você DEVE definir JWT_KEYS explicitamente e mantê-lo estável entre deploys.
# `okcms doctor` valida JWT_KEYS; `okcms deploy` recusa deploy sem ele.

# Admin ↔ API comunicação (DEV recomendado: modo proxy)
# PUBLIC_API_URL=/api  → Admin faz proxy /api para a API, cookies funcionam cross-port
# ADMIN_API_PROXY_TARGET=http://localhost:3000  → definido automaticamente pelo okcms dev/start
# Não é necessário /etc/hosts nem lvh.me para dev.

# DEV com lvh.me (alternativa): cookies cross-port via domínio compartilhado.
#   Adicione ao /etc/hosts: 127.0.0.1 api.lvh.me admin.lvh.me web.lvh.me
#   PUBLIC_API_URL=http://api.lvh.me:3000
#   AUTH_COOKIE_DOMAIN=.lvh.me

# 3. Aplique migrações do banco
bun run migrate

# 4. Suba todos os apps (API + Admin + Web + Worker)
bun run start

# 5. Execute diagnósticos se algo falhar
bun run doctor
```

**Ou faça tudo de uma vez com `bun run dev`:**

```bash
npx create-okcms@latest meu-site
cd meu-site
bun run dev
```

O `bun run dev` completa o `.env` (gera os segredos que faltam, mantém os valores existentes), sobe a infra do projeto (o MESMO compose que o `okcms deploy` reutiliza) e **espera o Postgres aceitar conexões** antes das migrations, deixa o Redis alcançável pelo host (o compose de infra o mantém só na rede interna, por design de produção — o dev grava um override só-de-dev em `.data/dev-infra.override.yml` que o `okcms deploy` nunca lê), aplica schema + seed + migrations, cria o primeiro admin (`SUPER_ADMIN`) quando o banco está vazio, sobe os apps e **imprime os endereços finais** (API · Admin · Web no localhost). É reexecutável — depois de um `docker compose down -v` tudo é recriado na próxima rodada — e fora de TTY exige `--yes` (com `--email/--name/--password` para o primeiro usuário).

O `init` pergunta em que língua escrever as docs (`README.md`, `PLUGIN.md`, `THEME.md`): **inglês** ou **português**. Em script/CI (sem TTY) ele não pergunta e o default é inglês — force com `--lang en` ou `--lang pt`. Só os arquivos Markdown são traduzidos; comandos, flags e código continuam iguais.

Logo depois, ele pergunta se quer instalar as dependências do projeto agora (mesmo menu de setas). Respondendo **Não** — ou passando `--no-install` — a instalação é pulada. Com `bun` disponível ela roda com um loader ao vivo que mostra a versão real de cada pacote conforme instala; sem bun, ele cai para o `npm`.

### Assistente interativo

Rode `okcms` **sem argumentos num terminal** e o assistente guiado abre — todos os comandos, fluxos e campos da CLI, navegados com as setas (e atalhos `1`-`9`):

```bash
okcms            # comando puro em TTY → o assistente
okcms menu       # alias explícito do mesmo assistente
```

- **Fluxos guiados** — `init`, `dev`, `deploy` (blue-green · simple · pm2) e `update`, com pré-cheagens (projeto, docker, portas ocupadas pelos apps locais) e escolha de doctor / retry / menu quando uma etapa falha.
- **Todos os comandos do CLI**, agrupados por área. Os destrutivos (`db:restore`, `db:rollback`, `rollback`, `update`) ganham ⚠ e uma confirmação extra além da normal. Cada execução imprime primeiro a linha exata `$ okcms …`, então tudo que foi feito na tela pode ser scriptado depois.
- **Entrevista do `.env`** — o schema completo (47 campos), cada um com uma explicação curta, o valor atual (segredos mascarados) e Enter mantendo-o. Nada é gravado até o resumo final ser confirmado uma única vez; Ctrl+C em qualquer ponto descarta o plano inteiro.
- **Status adaptativo** — o menu sonda docker, serviços do compose, apps rodando e `.env`, e sugere o próximo passo (init → env → infra → apps → deploy).
- **Idioma** — a UI começa em inglês e pode ser trocada para português (ou de volta) pelo menu; nomes de comandos e flags nunca são traduzidos. Durante um filho longo (`dev`, `start`) o Ctrl+C para o filho e volta ao menu em vez de matar o assistente.

Fora de um TTY (pipes, scripts, CI), `okcms` puro imprime o help estático — o comportamento de automação nunca muda.

---

## Deploy em Docker

O `okcms init` suporta **três targets de deploy**. Toda execução de `okcms deploy`, `okcms update --mode deploy` e `okcms redeploy` pergunta qual usar num menu de setas (navegue com ↑/↓, confirme com Enter, última escolha já pré-selecionada), e `--target blue-green|simple|pm2` pula o menu — a escolha fica guardada em `.deploy/state.json`:

- **blue/green** — lanes blue/green atrás do proxy nginx, troca sem downtime;
- **simple** — um stack só, sem lanes, em `docker-compose.app.yml` (projeto Docker `okcms-app`, containers `okcms-api`/`okcms-web`/`okcms-admin`/`okcms-worker`) com o nginx apontando para ele, restart breve em vez de troca sem downtime;
- **pm2** — processos no host via `pm2 startOrReload ecosystem.config.js --update-env`.

A sequência abaixo é a do target blue/green — o `okcms init` já escreve tudo que o deploy precisa:

```
meu-site/
├── docker/Dockerfile              # imagem única okcms/app (4 entrypoints)
├── docker/entrypoint.sh           # roteia api | admin | web | worker
├── docker-compose.infra.yml       # projeto `okcms`: rede, postgres, redis, proxy
├── docker-compose.deploy.yml      # projeto das lanes: 8 services blue/green
├── docker-compose.app.yml         # stack simples: projeto `okcms-app` (sem lanes)
├── deploy/nginx/templates/…       # template do proxy (envsubst)
├── deploy/nginx/conf.d/00-upstreams.conf   # reescrito pela CLI no swap
└── .deploy/state.json             # lane ativa + target + histórico (gitignored)
```

> ### `docker/` vs `infrastructure/` — o que é o que
>
> Dois diretórios contêm arquivos Docker, e eles são **intencionalmente diferentes**:
>
> | Diretório | Propósito |
> |-----------|-----------|
> | `docker/` (raiz do repo) | Imagem de desenvolvimento local deste monorepo. Copia todos os workspaces (`packages`, `plugins`, `themes`, `tools`) e instala com `--filter '@oktis-works/*'`. |
> | `infrastructure/docker/` | Imagem de produção escrita no projeto scaffoldado pelo `okcms init`. Instala apenas `--production`. |
>
> Não devem ser unificados. `infrastructure/**` é canônico: o `okcms init` copia
> `docker/Dockerfile`, `docker/entrypoint.sh`, `docker-compose.infra.yml`,
> `docker-compose.deploy.yml`, `docker-compose.app.yml` e `deploy/nginx/` dele para o
> projeto do operador.

```bash
okcms deploy --target blue-green     # primeiro deploy
okcms update --mode deploy           # o mesmo, a cada update
```

O que acontece, nesta ordem (blue/green):

1. preflight (docker + compose v2) e rede `okcms-net`;
2. infraestrutura no ar (postgres, redis, proxy) e healthcheck;
3. pacotes `@oktis-works/*` atualizados **no host**;
4. `docker compose build` da lane nova — ainda sem tráfego;
5. `okcms db:migrate` **no host** — falhou aqui e nada mudou;
6. sobe o edge (`api`, `web`, `admin`) da lane nova e espera cada healthcheck;
7. troca do proxy: `00-upstreams.conf` + `nginx -s reload` (conexões vivas);
8. **drena** o worker antigo (SIGTERM + `stop_grace_period`), sobe o novo;
9. derruba a lane antiga com `down` — **sem `-v`**, o volume de mídia é compartilhado;
10. grava `.deploy/state.json` (a lane antiga vira o caminho de rollback).

Qualquer falha nos passos 4–7 desfaz o que já foi feito e deixa a lane atual servindo. Detalhes completos em **[docs/docker-deploy.md](./docs/docker-deploy.pt-BR.md)**.

### Aplicando um plugin ou tema novo

Instalar extensão **não muda o que está no ar**: `plugins/` e `themes/` entram na imagem pelo `COPY . .` do build, e `themes/<n>/dist/theme.css` é compilado **no host** (o container não compila SCSS/Tailwind). Um plugin que mexe no banco precisa aplicar o SQL dele.

```bash
Copie diretórios completos de temas para `themes/`; a instalação de temas é somente por arquivos.
okcms redeploy
```

O `okcms redeploy` faz o ciclo completo, nesta ordem:

1. copia `plugins/<n>/migrations/*.sql` para `migrations/` — idempotente, e um nome fora de `V###__owner__nome.sql` **nunca** é copiado (quebraria todo `db:migrate`);
2. compila cada tema com `okcms theme:build`, gravando `themes/<n>/dist/theme-build.json` e a folha de estilo isolada;
3. roda o deploy do target escolhido — o mesmo do `okcms update --mode deploy`, só que **sem** `bun add` — o que mudou é conteúdo de extensão, não versão de pacote.

Falha no preparo (1 ou 2) aborta antes de tocar no deploy; falha no deploy faz rollback, como sempre. Opções úteis:

| Flag | Efeito |
|---|---|
| `-n, --dry-run` | Mostra o plano (o que seria copiado/compilado) e sai |
| `-p, --plugin <n>` / `-t, --theme <n>` | Restringe o **preparo** a uma extensão (o rebuild é sempre global) |
| `-M, --skip-migrations` | Não copia SQL de plugin para `migrations/` |
| `-B, --skip-theme-build` | Não compila estilos (só para rebuild de plugin) |
| `-y, --yes` | Sem prompts (CI) — as flags de deploy valem igual |

---

## Arquitetura

- **Frontend público**: renderer neutro + temas SSR isolados em Solid
- **Admin**: SPA Solid, pré-compilada com Vite (sem framework SSR)
- **Backend**: um processo Node.js + TypeScript + Hono servindo API, Admin e Web com roteamento por host; `--worker` roda apenas jobs
- **Extensões**: plugins (hooks, rotas, tipos de campo, blocos, slots de admin) e temas, carregados de `plugins/` e `themes/`
- **Banco de dados**: PostgreSQL 16+ com Row-Level Security
- **Jobs**: pg-boss no PostgreSQL — **cache / rate limit**: Redis (opcional, com fallback in-process)
- **Deploy**: imagens Docker atrás do nginx (lanes blue/green ou simple) ou pm2
- **Monorepo**: Bun workspaces — um pacote publicável (`@oktis-works/cms`) mais o wrapper sem escopo `create-okcms`

```mermaid
flowchart TD
    subgraph Clients["Clientes"]
        Visitor["Visitantes — site público"]
        Editor["Editores / admins — navegador"]
        APIClient["Clientes de API — Bearer JWT / API keys"]
    end

    subgraph Edge["Borda — nginx (deploy)"]
        Proxy["Proxy reverso · TLS · upstreams blue/green"]
    end

    subgraph Process["packages/cms — um processo (HTTP + jobs)"]
        App["server/app.ts — Hono, roteamento por host"]
        AdminSPA["src/admin — SPA Solid (pré-compilada)"]
        Routes["http/routes — /api/v1/*"]
        Web["web — SSR do tema"]
    end

    subgraph Modules["server/modules"]
        Tenant["tenant — AsyncLocalStorage + sessão RLS"]
        AuthMod["auth · web-auth — JWT RS256, RBAC, API keys"]
        ContentMod["content · fields · taxonomies · menus · comments"]
        Storage["storage — local ou compatível com S3"]
        ExtMod["plugins (hooks, rotas, slots de admin) · themes"]
        Jobs["queue — produtor pg-boss"]
    end

    subgraph Contracts["sdk — contratos públicos"]
        SdkPlugin["plugin — manifesto, permissões, PluginAPI"]
        SdkTheme["theme — ThemeSdkBridge"]
        SdkValidation["validation — gate do CMS_VERSION"]
    end

    subgraph Extensions["Extensões (filesystem)"]
        Themes["themes/* — SSR Solid + dist/theme-build.json"]
        Plugins["plugins/* — manifesto, hooks, tipos de campo, dist/admin/index.js"]
    end

    subgraph Data["Dados"]
        Pg[("PostgreSQL 16+ — principal, RLS")]
        Redis[("Redis — cache / rate limit (opcional)")]
        Media[("Mídia — volume local ou S3 / R2 / MinIO")]
    end

    subgraph Ops["Operador (host)"]
        Wrapper["create-okcms — wrapper sem escopo, dono do bin okcms"]
        Cli["cli — init · dev · db:migrate · plugin:build · theme:build · deploy"]
        Infra["infrastructure/ — Docker, compose e nginx canônicos"]
    end

    Visitor --> Proxy
    Editor --> Proxy
    APIClient --> Proxy
    Proxy -->|"host web"| App
    Proxy -->|"host admin.*"| App
    Proxy -->|"host api · /api/v1"| App
    App --> AdminSPA
    App --> Routes
    App --> Web
    AdminSPA -->|"fetch /api/v1 + /plugins/:name/admin-bundle"| Routes
    Routes --> Tenant
    Routes --> AuthMod
    Routes --> ContentMod
    Routes --> Storage
    Routes --> ExtMod
    Web --> ExtMod
    Web --> SdkTheme
    Web --> Themes
    ExtMod --> SdkPlugin
    ExtMod --> SdkValidation
    ExtMod --> Plugins
    ContentMod --> Pg
    AuthMod --> Pg
    Tenant --> Pg
    Jobs --> Pg
    ExtMod -.->|"invalidação, quando habilitado"| Redis
    Storage --> Media
    Wrapper --> Cli
    Cli -->|"copia os arquivos de deploy de"| Infra
    Cli -->|"db:migrate"| Pg
    Cli -->|"deploy · troca de upstream"| Proxy
    Cli -->|"plugin:build / theme:build"| Plugins
    Cli -->|"plugin:build / theme:build"| Themes
```

## Estrutura do Projeto

```
okcms/
├── packages/
│   ├── cms/                 # o produto — único pacote publicável
│   │   ├── src/server/      # app Hono + módulos (content, auth, plugins, themes, tenant…)
│   │   ├── src/admin/       # SPA Solid, compilada com Vite
│   │   ├── src/sdk/         # contratos públicos: plugin, theme, validation, types
│   │   ├── src/cli/         # a CLI `okcms`
│   │   ├── migrations/      # SQL versionado aplicado por `okcms db:migrate`
│   │   └── scripts/         # helpers de build + acceptance PostgreSQL
│   ├── create-okcms/        # wrapper sem escopo, dono do bin `okcms`
│   └── test-utils/          # helpers compartilhados de teste
├── infrastructure/          # Docker / compose / nginx canônicos
├── docker/                  # imagem de desenvolvimento local deste monorepo
├── plugins/                 # plugins empacotados (mermaid-field, editor-slot-example)
├── themes/                  # tema empacotado (default)
├── tools/                   # ferramentas do repo (migração WordPress, …)
├── scripts/                 # scripts de CI e verificação (check:*, sync-version)
├── docs/                    # guias (inglês + pt-BR)
└── tests/                   # testes de integração
```

`infrastructure/**` é a **fonte da verdade** dos artefatos de deploy: o `okcms init` copia
`docker/Dockerfile`, `docker/entrypoint.sh`, os arquivos compose e `deploy/nginx/` para o
projeto do operador. Edite direto — não existe corpus de assets gerado nem script de sync.

## Começando

### Pré-requisitos

- Node.js 22.23+
- Bun 1.4.4+
- Docker & Docker Compose v2 (para os targets `blue-green` e `simple` — `pm2` não precisa)
- PostgreSQL 16+

### Desenvolvimento

1. Clone o repositório
2. Instale as dependências:

   ```bash
   bun install
   ```

3. Suba o banco e o cache locais (Postgres + Redis):

   ```bash
   docker compose -f docker-compose.infra.yml up -d
   ```

4. Rode os apps API, Admin e Web (um único processo):

   ```bash
   bun run dev
   ```

### Build

```bash
# Build do produto (server, SDK, CLI, SPA do Admin) e dos bundles de plugin
bun run build

# Build apenas do pacote CMS (tsc + Vite)
bun --cwd=packages/cms run build

# Imagem Docker (equivalente à usada no deploy)
docker build -f infrastructure/docker/Dockerfile -t okcms/app .
```

### Testes

```bash
bun run test:run
bun run typecheck
bun run lint
```

## Variáveis de Ambiente

```bash
# Banco de dados (formato (a) variáveis, ou (b) DATABASE_URL com precedência)
DB_HOST=localhost
DB_PORT=5432
DB_NAME=okcms
DB_USER=postgres
DB_PASSWORD=
# DATABASE_URL=postgresql://user:password@localhost:5432/okcms

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Autenticação
# Chaves RS256 — geradas por `okcms init`/`okcms dev` quando vazias;
# em produção, defina JWT_KEYS explicitamente e mantenha estável entre deploys.
JWT_KEYS=

# Aplicação
NODE_ENV=development
PORT=3000        # api
WEB_PORT=3001    # site público
ADMIN_PORT=3011  # painel admin
```

Edite com o wizard: `okcms config`.

## Endpoints da API

### Health
- `GET /health` - Health check
- `GET /health/ready` - Readiness check
- `GET /health/live` - Liveness check

### Autenticação
- `POST /api/v1/auth/register` - Registra usuário
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/api-key-login` - Troca uma API key por access + refresh JWT (veja abaixo)
- `POST /api/v1/auth/refresh` - Refresh token
- `POST /api/v1/auth/logout` - Logout

### API Keys (clientes API-first)
- `GET /api/v1/api-keys` - Lista as keys emitidas (requer `read:apikey`)
- `POST /api/v1/api-keys` - Emite uma key (requer `create:apikey`) — o valor claro é retornado **uma única vez**
- `DELETE /api/v1/api-keys/:id` - Revoga uma key (requer `delete:apikey`)

A key nunca autoriza requests diretamente. Use-a uma vez para obter os JWTs:

```bash
curl -X POST http://localhost:3000/api/v1/auth/api-key-login \
  -H 'Content-Type: application/json' \
  -d '{"apiKey":"okcms_<prefix>_<secret>"}'
# → { accessToken, refreshToken, user, tenantId }
# depois use Authorization: Bearer <accessToken> e POST /api/v1/auth/refresh
```

Keys podem ser de uso único (`oneTime`) e/ou expirar em data definida. Apenas o hash SHA-256 é persistido; gerencie as keys no admin em **Settings → API keys**.

### Content
- `GET /api/v1/content` - Lista conteúdo
- `GET /api/v1/content/:id` - Obtém conteúdo por ID
- `GET /api/v1/content/slug/:slug` - Obtém conteúdo por slug
- `POST /api/v1/content` - Cria conteúdo
- `PUT /api/v1/content/:id` - Atualiza conteúdo
- `DELETE /api/v1/content/:id` - Deleta conteúdo
- `GET /api/v1/content/:id/versions` - Obtém versões do conteúdo

## Leia mais

Quer se aprofundar? Esses guias entram em detalhes sobre tópicos específicos:

| O que você quer saber | Guia |
|---|---|
| Referência completa de comandos CLI (todos, opções, flags) | [docs/cli-reference.pt-BR.md](./docs/cli-reference.pt-BR.md) |
| Deploy em Docker — targets, lanes, rollback, segurança | [docs/docker-deploy.pt-BR.md](./docs/docker-deploy.pt-BR.md) |
| Contribuir com código — dev local, qualidade, publicação | [docs/maintainer-guide.pt-BR.md](./docs/maintainer-guide.pt-BR.md) |
| Construindo plugins — manifest, hooks, admin UI, tipos de campo | [docs/plugin-development.pt-BR.md](./docs/plugin-development.pt-BR.md) |
| Construindo temas — SSR em Solid, SDK bridge, herança | [docs/theme-development.pt-BR.md](./docs/theme-development.pt-BR.md) |
| Contratos, segurança de migração, contexto do tenant, event store | [docs/settings-contract.md](./docs/settings-contract.md) · [docs/theme-preview.md](./docs/theme-preview.md) |
| Mapeamento conceitual WordPress → OkCMS | [docs/wordpress-conceptual-mapping.md](./docs/wordpress-conceptual-mapping.md) |
| Matriz de provedores e versões de banco | [docs/provider-matrix.pt-BR.md](./docs/provider-matrix.pt-BR.md) |

---

## Licença

O OkCMS é software livre licenciado sob a GNU General Public License, versão 2 ou qualquer versão posterior (GPL-2.0-or-later), a mesma licença usada pelo WordPress. Consulte [LICENSE](LICENSE) para o texto completo da licença.
