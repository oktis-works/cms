# Plano de Padronização de Variáveis de Ambiente e Fluxo `okcms dev`

**Status:** Planejamento (não altera código)  
**Produto:** OkCMS v2.1.0  
**Data:** 29/11/2026

---

## 1. Contexto e Motivação

O usuário reportou dois incômodos principais:

1. **`okcms dev` e `okcms start` são conceitualmente a mesma coisa** ("subir o ambiente de desenvolvimento"), mas `dev` faz infra + banco + apps enquanto `start` faz apenas apps. Isso força o usuário a digitar dois comandos em sequência (`dev` depois `start`).

2. **O preenchimento do `.env` está bagunçado**: há duas fontes de verdade para defaults (template hardcoded em `scaffold.ts` e `ENV_FIELDS` em `env-schema.ts`), variáveis órfãs que não aparecem em nenhum wizard, e lógica de geração de `JWT_KEYS` duplicada em três arquivos.

Este plano consolida todas as discussões, adendos e decisões para padronizar o fluxo de variáveis de ambiente e unificar os comandos `dev` e `start` (Opção D).

---

## 2. Mudança no Comando `okcms dev` (Opção D)

### Decisão
`okcms dev` **chama `okcms start` automaticamente ao final** do fluxo de setup. O usuário não precisa digitar `okcms start` depois de `okcms dev`.

### O que muda no fluxo

| Etapa | Antes | Depois |
|-------|-------|--------|
| 1 | `okcms dev` → setup (infra, banco, usuário) → termina | `okcms dev` → setup → **chama `startProject()`** → sobe apps |
| 2 | Usuário digita `okcms start` manualmente | Não necessário; `dev` já subiu os apps |
| 3 | `okcms menu` chama `dev` e depois chama `start` separadamente | `okcms menu` chama `dev`; `dev` já chama `start` internamente |

### Arquivos envolvidos (referência)
- `packages/cli/src/dev.ts` — função `runDev()`: ao final de `runDev()`, depois do sucesso do setup, chama `startProject({})` (ou o equivalente interno de `start.ts`).
- `packages/cli/src/start.ts` — função `startProject()`: continua existindo como comando standalone para quem já tem ambiente pronto e quer só subir apps.
- `packages/cli/src/wizard.ts` / fluxo de menu — ajuste para não chamar `start` separadamente após `dev`.

---

## 3. Fluxo de Variáveis de Ambiente — Estado Atual

### Etapas que tocam o `.env`

| Etapa | Comando | O que escreve no `.env` | Fonte dos valores |
|-------|---------|------------------------|-------------------|
| 1 | `okcms init` | Cria `.env.example` (template hardcoded) + `.env` com `JWT_KEYS` gerado | Template fixo em `scaffold.ts` |
| 2 | `okcms dev` | `fillMissingEnv()` completa campos `required` e `default` vazios | `ENV_FIELDS` de `env-schema.ts` |
| 3 | `okcms` (menu → env) | `runEnvInterview()` pergunta apenas campos `essential: true` | `ENV_FIELDS` (apenas essenciais) |
| 4 | `okcms config` | `--set K=V` ou interativo por seção | `ENV_FIELDS` (todas as seções) |

### Problemas identificados

1. **Duas fontes de verdade para defaults:** O template hardcoded em `scaffold.ts` (linhas ~403-501) e o `ENV_FIELDS` em `env-schema.ts` podem divergir. Não há teste que garanta que eles batem.

2. **Variáveis órfãs:** `AUTH_COOKIE_DOMAIN` e `ADMIN_API_PROXY_TARGET` aparecem no `.env.example` e no template do scaffold, mas **não existem em `ENV_FIELDS`**. Isso significa que:
   - Não aparecem na entrevista de env (`wizard-env.ts`)
   - Não aparecem no `okcms config` (`config-wizard.ts`)
   - Não são preenchidas por `fillMissingEnv()` (`dev.ts`)
   - O usuário só consegue editá-las à mão no arquivo

3. **Lógica de geração de `JWT_KEYS` duplicada:** `dev.ts`, `wizard-env.ts` e `config-wizard.ts` geram `JWT_KEYS` de forma independente, chamando `generateJwtKeysValue()`.

4. **Não há validação cruzada:** Não há verificação se o `.env.example` gerado pelo scaffold contém todas as chaves de `ENV_FIELDS`.

---

## 4. Mapa Completo de Variáveis por Categoria

### 🔴 A: Usuário DEVE preencher (essenciais, sem default seguro)

| Variável | Seção | Tipo | Default | Quando muda dev→prod | Quem preenche |
|----------|-------|------|---------|---------------------|---------------|
| `DB_HOST` | database | string | `localhost` | ✅ Sim (host remoto) | Usuário (wizard/init/dev) |
| `DB_PORT` | database | port | `5432` | ⚠️ Se porta não padrão | Usuário |
| `DB_NAME` | database | string | `okcms` | ⚠️ Se banco diferente | Usuário |
| `DB_USER` | database | string | `postgres` | ✅ Sim (usuário dedicado) | Usuário |
| `DB_PASSWORD` | database | secret | (vazio) | ✅ Sim (senha forte) | Usuário (obrigatório) |
| `DATABASE_URL` | database | database-url | (vazio) | ✅ Sim (URL remota) | Usuário (alternativa aos DB_\*) |
| `JWT_KEYS` | auth | secret | (vazio, gerado) | ✅ Sim (par RS256 estável em prod) | Sistema gera em dev; usuário deve definir em prod |

> **Nota:** `DB_PASSWORD` e `JWT_KEYS` são `required: true` e `essential: true`. O wizard entrevista esses. `JWT_KEYS` é gerado automaticamente se vazio em dev, mas em produção o operador deve setar manualmente e nunca mudar.

### 🟡 B: Sistema gera automaticamente (usuário não precisa tocar)

| Variável | Seção | Tipo | Valor gerado | Quem gera |
|----------|-------|------|--------------|-----------|
| `JWT_KEYS` | auth | secret | Par RS256 JSON (currentKid + keys) | `generateJwtKeysValue()` em `dev.ts`, `wizard-env.ts`, `config-wizard.ts` |

> **Problema:** A geração está duplicada em 3 arquivos. Deveria haver um único ponto de entrada.

### 🟢 C: Padrão fixo (nunca muda dev→prod, usuário não precisa tocar)

| Variável | Seção | Tipo | Default | Por que não muda |
|----------|-------|------|---------|------------------|
| `NODE_ENV` | app | enum | `development` | Muda para `production` em prod, mas o valor padrão é fixo |
| `HOST` | app | string | `0.0.0.0` | Interface de bind — infra, não comportamento |
| `PORT` | app | port | `3000` | Porta da API — padrão do sistema |
| `ADMIN_PORT` | ports | port | `3011` | Porta do Admin — padrão do sistema |
| `WEB_PORT` | ports | port | `3001` | Porta do Web — padrão do sistema |
| `CORS_ORIGINS` | app | string | `http://localhost:3011` | Domínios dev — muda em prod (ver seção D) |
| `TRUSTED_ORIGINS` | app | string | `http://localhost:3011,http://127.0.0.1:3011` | Muda em prod (ver seção D) |
| `PUBLIC_API_URL` | app | url | (vazio) | Muda em prod (ver seção D) |
| `PUBLIC_WEB_URL` | app | url | (vazio) | Muda em prod (ver seção D) |
| `TRUST_PROXY` | app | enum | `auto` | Comportamento fixo |
| `RATE_LIMIT_*` | app | number/duration | Vários defaults | Comportamento de rate limit — não muda |
| `CACHE_TTL` | cache | number | `3600` | Comportamento de cache |
| `CACHE_PREFIX` | cache | string | `bl:` | Prefixo fixo |
| `WORKER_*` | worker | enum/number | Vários defaults | Comportamento do worker |
| `STORAGE_LOCAL_PATH` | storage | path | `.data/storage` | Caminho local padrão |
| `BCRYPT_ROUNDS` | auth | number | `12` | Custo de hash — raramente muda |
| `JWT_EXPIRES_IN` | auth | duration | `15m` | Vida do token — padrão fixo |
| `REFRESH_TOKEN_EXPIRES_IN` | auth | duration | `7d` | Vida do refresh — padrão fixo |
| `AUTH_CSRF_ENABLED` | auth | boolean | `true` | Segurança — sempre ativo |
| `AUTH_COOKIE_ACCESS_MAXAGE` | auth | number | `900` | 15 min — padrão fixo |
| `AUTH_COOKIE_REFRESH_MAXAGE` | auth | number | `2592000` | 30 dias — padrão fixo |
| `OKCMS_VERSION` | deploy | string | `latest` | Tag da imagem |

### 🟠 D: Muda de dev → prod (usuário DEVE revisar/alterar)

| Variável | Seção | Valor Dev | Valor Produção | Por que muda |
|----------|-------|-----------|----------------|--------------|
| `PUBLIC_API_URL` | app | `/api` | `https://api.seudominio.com` | Domínio real |
| `PUBLIC_WEB_URL` | app | (vazio) | `https://seudominio.com` | Domínio real |
| `CORS_ORIGINS` | app | `http://localhost:3011` | `https://admin.seudominio.com` | Domínio real |
| `TRUSTED_ORIGINS` | app | `http://localhost:3011,...` | `https://admin.seudominio.com,...` | Domínio real |
| `AUTH_COOKIE_DOMAIN` | auth | `localhost` | `.seudominio.com` | Cookie compartilhado entre subdomínios |
| `AUTH_COOKIE_SAMESITE` | auth | `lax` | `lax` ou `none` | Veja análise anterior |
| `AUTH_COOKIE_SECURE` | auth | `false` | `true` | HTTPS obrigatório em prod |
| `REDIS_HOST` | redis | `localhost` | Host remoto | Infra diferente |
| `REDIS_PORT` | redis | `6379` | Porta remota | Infra diferente |
| `REDIS_PASSWORD` | redis | (vazio) | Senha do Redis | Segurança |
| `STORAGE_DRIVER` | storage | `local` | `s3` / `r2` / `minio` | Armazenamento de mídia |
| `STORAGE_BUCKET` | storage | (vazio) | Nome do bucket | Só com driver não-local |
| `STORAGE_ENDPOINT` | storage | (vazio) | Endpoint S3 | Só com driver não-local |
| `STORAGE_ACCESS_KEY` | storage | (vazio) | Access key | Só com driver não-local |
| `STORAGE_SECRET_KEY` | storage | (vazio) | Secret key | Só com driver não-local |
| `SERVER_NAME` | deploy | `_` | `seudominio.com` | Nginx server_name |
| `ADMIN_SERVER_NAME` | deploy | `admin.localhost` | `admin.seudominio.com` | Nginx admin |

### ⚪ E: Variáveis órfãs (no `.env` mas NÃO em `ENV_FIELDS`)

| Variável | Onde aparece | Problema |
|----------|-------------|----------|
| `AUTH_COOKIE_DOMAIN` | `.env.example`, template do scaffold.ts | Não está em `ENV_FIELDS` → não aparece em nenhum wizard |
| `ADMIN_API_PROXY_TARGET` | `.env.example`, template do scaffold.ts | Mesmo problema |

> Essas duas são importantes para o funcionamento do Admin↔API (proxy e cookie domain), mas o usuário **não consegue editá-las** pelo `okcms config` nem pela entrevista de env.

---

## 5. Fluxo Completo do Usuário (passo a passo)

### Fluxo 1: Primeira instalação (`okcms init`)

```
1. okcms init meu-projeto
   ├─ Cria .env.example (template hardcoded → futuro: gerado de ENV_FIELDS)
   ├─ Cria .env com JWT_KEYS gerado automaticamente
   └─ Usuário edita .env à mão para definir DB_PASSWORD, etc.
```

### Fluxo 2: Ambiente de desenvolvimento (`okcms dev`)

```
2. okcms dev
   ├─ loadEnvFile() lê .env
   ├─ fillMissingEnv(): preenche campos required e default vazios de ENV_FIELDS
   ├─ env.save() persiste as mudanças
   ├─ syncProcessEnv(): atualiza process.env para filhos
   ├─ Se JWT_KEYS estava vazio, foi gerado automaticamente
   └─ [NOVO] Chama startProject() ao final → sobe API + Admin + Web + Worker
```

### Fluxo 3: Ajuste guiado de env (`okcms menu → env`)

```
3. okcms (menu) → env
   ├─ runEnvInterview() lista apenas campos essential: true de ENV_FIELDS
   ├─ Para cada campo: mostra valor atual (segredos mascarados), Enter mantém
   ├─ JWT_KEYS: se ausente/inválido, oferece gerar par RS256
   ├─ Após confirmação, env.save(path) + syncProcessEnv()
   └─ [NOVO] Não chama start separadamente (dev já faz isso)
```

### Fluxo 4: Ajustes finos (`okcms config`)

```
4. okcms config --set JWT_KEYS=...        (CI/script, validação atômica)
   okcms config --list                     (leitura, segredos mascarados)
   okcms config                            (interativo por seção)
   ├─ Para cada seção: lista campos aplicáveis (filtrados por 'when')
   ├─ Usuário edita, confirma, env.save()
   └─ syncProcessEnv() após salvar
```

---

## 6. Proposta de Padronização (sem alterar código ainda)

### 6.1. Fonte única de verdade

**Tornar `ENV_FIELDS` (`env-schema.ts`) a única fonte de verdade** para:

- O template do `.env.example` gerado pelo `scaffold.ts`
- Os campos mostrados na entrevista de env (`wizard-env.ts`)
- Os campos disponíveis no `okcms config` (`config-wizard.ts`)
- Os campos preenchidos por `fillMissingEnv()` (`dev.ts`)

### 6.2. Ações de padronização

| Código | Ação | Descrição |
|--------|------|-----------|
| **A1** | Adicionar `AUTH_COOKIE_DOMAIN` e `ADMIN_API_PROXY_TARGET` a `ENV_FIELDS` | Ou removê-los do template se não forem essenciais. Hoje são órfãs. |
| **A2** | Gerar o template do `.env.example` a partir de `ENV_FIELDS` | Substituir o template hardcoded em `scaffold.ts` por geração baseada no schema. |
| **A3** | Centralizar a geração de `JWT_KEYS` em `jwt-keys.ts` | Usar um único ponto em `dev.ts`, `wizard-env.ts` e `config-wizard.ts`. |
| **A4** | Adicionar teste de validação cruzada | Validar que todo campo de `ENV_FIELDS` aparece no `.env.example`, e vice-versa. |
| **A5** | Adicionar check no `okcms deploy` | Se `NODE_ENV=production` e `AUTH_COOKIE_SAMESITE=lax` com domínios separados sem proxy, alertar. |
| **A6** | Unificar `dev` e `start` (Opção D) | `okcms dev` chama `startProject()` ao final; menu não chama `start` separadamente. |

---

## 7. Como Ficaria o Fluxo Guiado Após Padronização

### Etapa 1: `okcms init`

```
Gera .env.example com TODAS as chaves de ENV_FIELDS (com seus defaults ou vazios para required)
Gera .env com:
  - JWT_KEYS gerado (se não existir)
  - Valores default para campos com default
  - Campos required vazios para o usuário preencher depois
```

### Etapa 2: `okcms dev` (inclui start no final)

```
fillMissingEnv() preenche automaticamente:
  - Campos required vazios → JWT_KEYS (gerado) ou generateSecret(48)
  - Campos com default vazios → recebe o default

Usuário ainda precisa editar .env à mão para:
  - DB_PASSWORD (obrigatório, sem default)
  - Valores de produção (PUBLIC_API_URL, CORS_ORIGINS, etc.)

Ao final do setup bem-sucedido, dev chama startProject() automaticamente:
  - Sobe API, Admin, Web e Worker
  - Usuário NÃO precisa digitar okcms start
```

### Etapa 3: Entrevista guiada (`okcms menu → env`)

```
Mostra apenas campos essential: true de ENV_FIELDS:
  - DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD
  - DATABASE_URL (alternativa)
  - REDIS_HOST
  - JWT_KEYS (oferece gerar se ausente)

Usuário preenche ou Enter mantém
Salva após confirmação
[Não chama start separadamente — dev já faz isso]
```

### Etapa 4: `okcms config` (ajustes finos)

```
Todas as seções de ENV_FIELDS disponíveis:
  app, database, redis, auth, storage, worker, cache, ports, deploy

Usuário edita valores não-essenciais:
  - PUBLIC_API_URL, CORS_ORIGINS, TRUSTED_ORIGINS
  - AUTH_COOKIE_DOMAIN, AUTH_COOKIE_SAMESITE, AUTH_COOKIE_SECURE
  - STORAGE_DRIVER, STORAGE_BUCKET, etc.
  - SERVER_NAME, ADMIN_SERVER_NAME
```

---

## 8. Resumo: O Que o Usuário Realmente Precisa Preencher

| Contexto | Variáveis que o usuário DEVE preencher | Variáveis que o sistema preenche sozinho | Variáveis que são padrão (não tocar) |
|----------|--------------------------------------|----------------------------------------|-------------------------------------|
| **Init** | Nenhuma (apenas editar depois) | `JWT_KEYS` | Todas as defaults de `ENV_FIELDS` |
| **Dev** | `DB_PASSWORD`, valores de conexão | `JWT_KEYS`, defaults de `ENV_FIELDS` | Portas, rate limits, cache, worker |
| **Produção** | `DB_*`, `JWT_KEYS` (par estável), `PUBLIC_API_URL`, `CORS_ORIGINS`, `AUTH_COOKIE_*`, `REDIS_*`, `STORAGE_*`, `SERVER_NAME`, `ADMIN_SERVER_NAME` | Nenhum (todos devem ser definidos explicitamente) | `NODE_ENV=production` (ou deixe o sistema definir) |

---

## 9. Observação Sobre `SameSite=lax` em Produção

Manter `AUTH_COOKIE_SAMESITE=lax` em produção é possível **se todo o tráfego da API passar pelo proxy do Admin (mesmo host)**. Nesse caso, o navegador vê o cookie como same-site e envia normalmente.

Se usar domínios separados (`api.seudominio.com` e `admin.seudominio.com` sem proxy), `lax` **não funciona** (cookie não enviado em fetch cross-origin). Nesse caso, é necessário `SameSite=None` + `Secure=true` + `HttpOnly`, com CSRF double-submit já presente no OkCMS como camada adicional.

---

## 10. Próximos Passos (quando decidir implementar)

1. Criar/ajustar `ENV_FIELDS` em `env-schema.ts` para incluir `AUTH_COOKIE_DOMAIN` e `ADMIN_API_PROXY_TARGET`.
2. Gerar template do `.env.example` a partir de `ENV_FIELDS` em `scaffold.ts`.
3. Centralizar geração de `JWT_KEYS` em `jwt-keys.ts`.
4. Modificar `runDev()` em `dev.ts` para chamar `startProject()` ao final.
5. Ajustar fluxo de menu (`wizard.ts`) para não chamar `start` separadamente após `dev`.
6. Adicionar teste de validação cruzada (`ENV_FIELDS` vs `.env.example`).
7. Adicionar check de `SameSite` no `okcms deploy` (opcional).

---
*Este é um documento de planejamento. Nenhum código foi alterado.*