// @oktis-works/cms - `okcms dev` (F5)
//
// Um comando só para subir o ambiente de desenvolvimento do zero:
//
//   1. `.env`      completa o que falta (segredos gerados, valores existentes
//                  NUNCA são tocados);
//   2. infra      sobe o compose de infra do projeto (Postgres/MySQL/MariaDB + redis) —
//                  a MESMA infra que os alvos de `okcms deploy` reutilizam —
//                  e ESPERA o banco aceitar conexões antes de qualquer migration.
//                  O compose de infra não publica o redis no host (por design de
//                  produção); para os apps de HOST funcionarem, o dev escreve
//                  um override SOLO de dev em `.data/dev-infra.override.yml`
//                  que publica `127.0.0.1:6379` — o deploy recria o serviço
//                  sem ele (a porta some sozinha, o volume fica intacto);
//   3. banco      schema core + seed idempotente + migrations de `./migrations`
//                  (o mesmo caminho do `okcms db:migrate`);
//   4. usuário    se não existe NINGUÉM no banco, cria o primeiro admin
//                  (SUPER_ADMIN) pelo mesmo caminho do `okcms user:create`;
//   5. apps       `okcms start` (api · admin · web · worker no host) e os
//                  endereços finais impressos (API/Admin/Web no localhost).
//
// Cada etapa é reexecutável — rodar de novo depois de um
// `docker compose down -v` recria tudo na hora.
//
// Pontos de colisão com `okcms deploy` (aqui tratados, não deixados pra lá):
//
//   • PORTAS — os apps do `start` ocupam as mesmas portas que os containers
//     do deploy; por isso o resumo final lembra sempre: `okcms stop` antes
//     de `okcms deploy`. Se já houver apps rodando, o assistente pergunta se
//     reinicia (para não brigar por porta).
//   • .ENV — só chaves QUE FALTAM são escritas; nenhum valor existente é
//     sobrescrito, e nenhum workaround "de dev" (ex.: REDIS_HOST=disabled)
//     é gravado no arquivo: sem Docker o passo avisa e segue, deixando a
//     decisão do operador.
//   • BANCO — o compose de infra é o mesmo do deploy (projeto `okcms`); o
//     schema é versionado e o seed é idempotente, então nada do que o dev
//     faz é jogado fora quando você muda para produção.
//
// Fora de TTY o fluxo completo exige `--yes` (mesma política do
// `okcms update`); o primeiro usuário em scripts vem de
// `--email/--name/--password`.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { connect } from 'node:net';
import { join, dirname } from 'node:path';

import {
  COMPOSE_INFRA_FILE,
  INFRA_PROJECT,
  composeAvailable,
  defaultRunner,
  dockerAvailable,
  infraCompose,
  type Runner,
} from './docker.js';
import { EnvFile, loadEnvFile, syncProcessEnv } from './env-file.js';
import { ENV_FIELDS } from './env-schema.js';
import { assertHostOnly, generateSecret, type ContainerProbe } from './guards.js';
import { generateJwtKeysValue, isJwtKeysConfigured } from './jwt-keys.js';
import { loadProjectConfig } from './project-config.js';
import { Prompt } from './prompt.js';
import { getInfraComposePath } from './assets.js';

export interface DevUserInput {
  email: string;
  name: string;
  password: string;
  /** Default: SUPER_ADMIN (o primeiro usuário do dev). */
  role?: string;
}

/**
 * Pontos que tocam o banco/servidor — injetáveis para os testes ficarem
 * herméticos (sem Postgres real). Em produção, o default usa os mesmos
 * módulos dos comandos `db:migrate`/`user:create`/`start`.
 */
export interface DevHooks {
  /** Schema core + seed + migrations de `./migrations`. */
  prepareDatabase: () => Promise<void>;
  /** Existe algum usuário no banco? */
  anyUserExists: () => Promise<boolean>;
  /** Retorna o primeiro usuário (email, password_hash) para validar hash. */
  getFirstUser: () => Promise<{ email: string; password_hash: string } | null>;
  /** Verifica se o hash é um hash bcrypt válido. */
  isValidBcryptHash: (hash: string) => Promise<boolean>;
  /** Verifica se um e-mail específico já existe no banco. */
  userExistsByEmail: (email: string) => Promise<boolean>;
  /** Redefine a senha de um usuário existente. */
  resetUserPassword: (input: { email: string; password: string }) => Promise<void>;
  /** Cria o primeiro admin (mesmo caminho do `user:create`). */
  createUser: (input: DevUserInput) => Promise<void>;
  /** Sobe api · admin · web · worker (bloqueia — é o processo do dev). */
  startApps: () => Promise<void>;
  /** Build and watch React/Solid themes (dev). Optional in tests. */
  startThemeWatchers?: () => Promise<(() => void) | void> | (() => void) | void;
}

export interface DevOptions {
  /** `--yes`: sem prompts, todos os defaults. */
  yes?: boolean;
  /** `--skip-start`: prepara tudo e não sobe os apps. */
  skipStart?: boolean;
  /** `--no-infra`: não sobe o compose de infra (banco externo). */
  noInfra?: boolean;
  /** `--force`: roda mesmo dentro de container (não recomendado). */
  force?: boolean;
  /** Primeiro admin (obrigatório em não-TTY quando não há usuários). */
  email?: string;
  name?: string;
  password?: string;
  cwd?: string;
  runner?: Runner;
  prompt?: Prompt;
  /** `assertHostOnly` probe (tests). */
  probe?: ContainerProbe;
  /** `--force-env`: sobrescreve chaves existentes no .env (ex.: DATABASE_URL). */
  forceEnv?: boolean;
  hooks?: DevHooks;
  log?: (message: string) => void;
  /** Sondas/timeouts da infra (tests). */
  infraWait?: InfraWaitOptions;
}

const isEmail = (value: string): string | null =>
  /.+@.+\..+/.test(value) ? null : 'invalid email';
const nonEmpty = (value: string): string | null =>
  value.trim().length > 0 ? null : 'required';
const min8 = (value: string): string | null =>
  value.length >= 8 ? null : 'min 8 characters';

const defaultSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

/** TCP reachável? Usado para esperar o banco e checar o redis do host. */
export const defaultTcpProbe = (
  host: string,
  port: number,
  timeoutMs = 2000
): Promise<boolean> =>
  new Promise((resolve) => {
    const socket = connect({ host, port, timeout: timeoutMs });
    const settle = (ok: boolean): void => {
      socket.destroy();
      resolve(ok);
    };
    socket.once('connect', () => settle(true));
    socket.once('error', () => settle(false));
    socket.once('timeout', () => settle(false));
  });

export interface InfraWaitOptions {
  tcpProbe?: (host: string, port: number, timeoutMs?: number) => Promise<boolean>;
  sleep?: (ms: number) => Promise<void>;
  /** Timeout do banco (ms). Default 60s — primeiro boot do volume é lento. */
  postgresWaitMs?: number;
  /** Timeout do redis no host (ms). Default 30s. */
  redisWaitMs?: number;
  /**
   * Aplica o override (recria o serviço redis) quando o probe falha?
   * `runDev` liga só quando a infra subiu agora ou já está rodando — quem
   * recusou o passo de infra não tem serviço recriado às costas.
   */
  apply?: boolean;
}

/**
 * Waits for the selected database service from the compose project to accept
 * connections. The TCP fallback covers externally managed databases.
 */
export async function waitForDatabaseReady(
  runner: Runner,
  record: Record<string, string>,
  opts: InfraWaitOptions = {}
): Promise<boolean> {
  const sleep = opts.sleep ?? defaultSleep;
  const probe = opts.tcpProbe ?? defaultTcpProbe;
  const timeoutMs = opts.postgresWaitMs ?? 60_000;
  const deadline = Date.now() + timeoutMs;
  const user = record['DB_USER'] || 'postgres';
  const db = record['DB_NAME'] || 'okcms';
  const hostPort = Number(record['DB_HOST_PORT'] || record['DB_PORT'] || 5432);
  const containerName = 'okcms-postgres';
  const check = ['pg_isready', '-U', user, '-d', db];

  for (;;) {
    const result = runner(
      'docker',
      ['exec', containerName, ...check],
      { timeoutMs: 5_000 }
    );
    if (result.ok) return true;
    if (/No such container/i.test(result.stderr)) {
      return probe('127.0.0.1', hostPort);
    }
    if (Date.now() >= deadline) return false;
    await sleep(2_000);
  }
}

/** Override SOLO de dev: publica o redis em loopback para os apps de HOST. */
export const DEV_INFRA_OVERRIDE = `# Written by \`okcms dev\` — publishes Redis on loopback (127.0.0.1) so the
# HOST processes (api/admin/web/worker from \`okcms start\`) can reach it.
# The deploy re-runs compose WITHOUT this file: Redis goes back to
# network-only (containers reach it as \`redis\` on okcms-net). The named
# volume okcms-redis-data is untouched by both paths.
#
# Safe to delete; \`okcms dev\` rewrites it on the next run.
services:
  redis:
    ports:
      - "127.0.0.1:\${REDIS_PORT:-6379}:6379"
`;

/**
 * Garante o Redis alcançável do host quando o .env aponta para
 * localhost/127.0.0.1: o compose de infra NÃO publica a 6379 (por design de
 * produção), então o dev recria só o serviço redis com um override de dev
 * (loopback) — volume preservado, deploy volta ao normal sem o override.
 */
export async function ensureRedisOnHost(
  prompt: Prompt,
  runner: Runner,
  cwd: string,
  record: Record<string, string>,
  opts: InfraWaitOptions = {}
): Promise<void> {
  const host = (record['REDIS_HOST'] ?? 'localhost').trim() || 'localhost';
  if (host === 'disabled') return;
  if (!['localhost', '127.0.0.1', '::1'].includes(host)) return; // external redis

  const port = Number(record['REDIS_PORT'] || 6379);
  const tcpProbe = opts.tcpProbe ?? defaultTcpProbe;
  const sleep = opts.sleep ?? defaultSleep;
  const timeoutMs = opts.redisWaitMs ?? 30_000;
  const deadline = Date.now() + timeoutMs;

  if (await tcpProbe('127.0.0.1', port)) return; // already reachable (new compose or previous override)

  if (!opts.apply) {
    prompt.warn('Redis not reachable on host — run `okcms dev` and accept the infra step, or use REDIS_HOST=disabled (dev only).');
    return;
  }

  const composeFile = join(cwd, COMPOSE_INFRA_FILE);
  if (
    !dockerAvailable(runner) ||
    !composeAvailable(runner).ok ||
    !existsSync(composeFile)
  ) {
    prompt.warn('Redis not reachable on host — worker queues will not connect');
    prompt.info('start the infrastructure (`okcms dev` → Yes), or set REDIS_HOST=disabled to run without queues (dev only)');
    return;
  }

  prompt.write('\nRedis not reachable on host — publishing port 6379 on loopback via dev override...\n');

  const overridePath = join(cwd, '.data', 'dev-infra.override.yml');
  mkdirSync(dirname(overridePath), { recursive: true });
  writeFileSync(overridePath, DEV_INFRA_OVERRIDE);

  const runnerWithOverride = (args: string[]) =>
    infraCompose(cwd, ['-f', COMPOSE_INFRA_FILE, '-f', overridePath, ...args], runner, true);

  const result = await runnerWithOverride(['up', '-d', 'redis']);
  if (!result.ok) {
    prompt.error('failed to recreate redis with loopback override');
    return;
  }

  for (;;) {
    if (await tcpProbe('127.0.0.1', port)) {
      prompt.success('Redis reachable on host (loopback)');
      return;
    }
    if (Date.now() >= deadline) {
      prompt.error('Redis did not become reachable on host in time');
      return;
    }
    await sleep(2_000);
  }
}

async function defaultHooks(log: (message: string) => void, cwd = process.cwd()): Promise<DevHooks> {
  return {
    prepareDatabase: async () => {
      const { getMigrationsDir, prepareDb } = await import('./db-prepare.js');
      const { runMigrations } = await import('../server/db/index.js');
      // Run migrations before seeding so upgrades can add columns required by
      // the seed, including databases created by an earlier CLI release.
      const tenantId = await prepareDb({}, { seed: false, syncTheme: false });
      const result = await runMigrations(tenantId, getMigrationsDir({}));
      if (result.applied.length > 0 || result.skipped.length > 0) {
        log(`✓ migrations: ${result.applied.length} applied, ${result.skipped.length} skipped`);
      }
      await prepareDb({}, { ensureSchema: false, seed: true });
    },
    anyUserExists: async () => {
      const { anyUserExists } = await import('./users.js');
      return anyUserExists();
    },
    getFirstUser: async () => {
      const { getFirstUser } = await import('./users.js');
      return getFirstUser();
    },
    isValidBcryptHash: async (hash: string) => {
      const { isValidBcryptHash } = await import('./users.js');
      return isValidBcryptHash(hash);
    },
    userExistsByEmail: async (email: string) => {
      const { userExistsByEmail } = await import('./users.js');
      return userExistsByEmail(email);
    },
    resetUserPassword: async (input: { email: string; password: string }) => {
      const { resetUserPassword } = await import('./users.js');
      await resetUserPassword(input);
    },
    createUser: async (input: DevUserInput) => {
      const { createUserAccount } = await import('./users.js');
      await createUserAccount(input);
    },
    startApps: async () => {
      const { startProject } = await import('./start.js');
      // `dev` owns the theme watchers: it starts them before the database step
      // because theme synchronization depends on the compiled artifact.
      await startProject({}, { cwd, themeWatchers: false });
    },
    startThemeWatchers: async () => {
      const { startProjectThemeWatchers } = await import('./theme-dev.js');
      await startProjectThemeWatchers({ cwd });
    },
  };
}

export async function runDev(opts: DevOptions = {}): Promise<number> {
  const cwd = opts.cwd ?? process.cwd();
  const runner = opts.runner ?? defaultRunner;
  const prompt = opts.prompt ?? new Prompt();
  const log = opts.log ?? ((message: string) => console.log(message));
  const interactive = prompt.interactive && opts.yes !== true;

  const guard = assertHostOnly('okcms dev', { force: opts.force, probe: opts.probe });
  if (!guard.ok) {
    prompt.error(guard.message);
    return 1;
  }

  // Mesma política do `okcms update`: sem TTY não existe assistente implícito.
  if (!interactive && opts.yes !== true) {
    prompt.warn('interactive confirmation required for the full dev setup.');
    prompt.info('Run `okcms dev --yes` in scripts; add --email/--name/--password for the first user.');
    return 1;
  }

  const hooks = opts.hooks ?? (await defaultHooks(log, cwd));
  prompt.heading('OkCMS dev');

  // ---- 0. .env -------------------------------------------------------------
  const envPath = join(cwd, '.env');
  const examplePath = join(cwd, '.env.example');
  const env = existsSync(envPath)
    ? loadEnvFile(envPath)
    : new EnvFile(existsSync(examplePath) ? readFileSync(examplePath, 'utf-8') : '', envPath);

  const missing = fillMissingEnv(env, { force: opts.forceEnv === true });
  if (missing.length > 0) {
    if (interactive) {
      const go = await prompt.confirm(
        `Complete .env — ${missing.length} value(s) missing (secrets are generated, existing values are kept)?`,
        { defaultValue: true }
      );
      if (!go) {
        prompt.error('.env is incomplete — `okcms dev` needs the required values to continue.');
        return 1;
      }
    }
    env.save();
    prompt.success(`.env completed: ${missing.join(', ')}`);
  } else {
    prompt.success('.env is ready');
  }

  // O processo pode nascer com snapshot antigo/parado do .env (o bun carrega
  // `.env` no start e não sobrescreve o que já está definido — shell pode ter
  // exportado o placeholder vazio do init). O arquivo é a fonte: sem esta
  // cura as migrations conectam com '' enquanto o compose criou o banco com o
  // valor da .env da raiz.
  syncProcessEnv(env);

  // ---- 1.5. Segredos automáticos (JWT_KEYS) ------
  // AUTH_COOKIE_DOMAIN não é mais setado para .lvh.me: o dev usa proxy mode
  // (PUBLIC_API_URL=/api + ADMIN_API_PROXY_TARGET) que faz cookies funcionarem
  // same-origin (admin:3011 → api:3000 via proxy). Em produção, o operador deve
  // configurar AUTH_COOKIE_DOMAIN=.seudominio.com no .env.
  const envRecord = env.toRecord();
  if (!isJwtKeysConfigured(envRecord['JWT_KEYS'])) {
    env.set('JWT_KEYS', generateJwtKeysValue());
    prompt.info(`JWT_KEYS gerado automaticamente (chaves RS256 persistidas no .env)`);
  }
  env.save();

  // ---- 1.6. Aviso de precedência de DATABASE_URL ------
  const databaseUrl = envRecord['DATABASE_URL']?.trim();
  if (databaseUrl) {
    prompt.warn(
      `DATABASE_URL está definido e tem precedência sobre DB_* (DB_HOST/DB_PORT/DB_NAME/DB_USER). ` +
      `Se quiser usar DB_*, remova DATABASE_URL do .env ou use --force-env.`
    );
  }

  // ---- 2. infra (compose do projeto — o mesmo que o deploy reutiliza) ------
  const record = env.toRecord();
  const engine = record['DB_ENGINE'] ?? 'postgres';
  if (engine !== 'postgres') {
    prompt.error(`DB_ENGINE=${engine} is not a supported database provider. Use postgres.`);
    return 1;
  }
  let startedDb = false;
  let startedRedis = false;

  const dbHost = record['DB_HOST'] ?? 'localhost';
  const dbPort = Number(record['DB_PORT'] || record['DB_HOST_PORT'] || 5432);
  const dbName = record['DB_NAME'] ?? 'okcms';
  const dbUser = record['DB_USER'] ?? 'postgres';
  const dbPassword = record['DB_PASSWORD'] ?? '';
  const dbUrl = envRecord['DATABASE_URL']?.trim() ?? undefined;

  if (opts.noInfra !== true) {
    const composeFile = join(cwd, COMPOSE_INFRA_FILE);
    if (dockerAvailable(runner) && composeAvailable(runner).ok && existsSync(composeFile)) {
      // Verificar e reservar portas disponíveis antes de subir o compose
      const dbPort = Number(record['DB_PORT'] || record['DB_HOST_PORT'] || 5432);
      const redisPort = Number(record['REDIS_PORT'] || 6379);
      const availableDbPort = await findAvailablePort(dbPort, runner);
      const availableRedisPort = await findAvailablePort(redisPort, runner);
      if (availableDbPort !== dbPort) {
        prompt.warn(`Porta ${dbPort} ocupada, usando ${availableDbPort} para PostgreSQL`);
        env.set('DB_PORT', availableDbPort.toString());
        if (!dbUrl) {
          // Atualizar DATABASE_URL se não estiver definido
          if (!databaseUrl) {
            env.set('DATABASE_URL', `postgresql://${dbUser}:${record['DB_PASSWORD']}@${dbHost}:${availableDbPort}/${dbName}`);
          }
        }
        prompt.info(`DB_PORT atualizado para ${availableDbPort}`);
      }
      if (availableRedisPort !== redisPort) {
        prompt.warn(`Porta ${redisPort} ocupada, usando ${availableRedisPort} para Redis`);
        env.set('REDIS_PORT', availableRedisPort.toString());
      }
      env.save();
      syncProcessEnv(env);

      // Pergunta individualmente para o banco
      const goDb = !interactive ||
        (await prompt.confirm(`Start the ${engine} database container?`, { defaultValue: true }));
      // Pergunta individualmente para o Redis
      const goRedis = !interactive ||
        (await prompt.confirm('Start the Redis container?', { defaultValue: true }));

      if (goDb || goRedis) {
        prompt.write('\nStarting infrastructure...\n');
        const services = [];
        if (goDb) services.push(engine);
        if (goRedis) services.push('redis');
        const result = infraCompose(cwd, ['up', '-d', ...services], runner, true);
        if (!result.ok) {
          prompt.error(`failed to start the infrastructure — run \`docker compose -f ${getInfraComposePath()} up -d\` to see why`);
          return 1;
        }
        if (goDb) startedDb = true;
        if (goRedis) startedRedis = true;
        prompt.success(`infrastructure is up${goDb ? ` (${engine})` : ''}${goRedis ? ' (redis)' : ''}`);
        prompt.info('same infra reused by `okcms deploy` targets — nothing to redo later');
      }

      // Espera o banco aceitar conexões
      if (startedDb || interactive) {
        const dbLabel = engine === 'postgres' ? 'postgres' : engine;
        prompt.write(`Waiting for ${dbLabel} to accept connections...\n`);
        const ready = await waitForDatabaseReady(runner, record, {
          ...opts.infraWait,
          postgresWaitMs: opts.infraWait?.postgresWaitMs ?? (startedDb ? 60_000 : 10_000),
        });
        if (ready) {
          prompt.success(`${dbLabel} is ready`);
        } else if (startedDb) {
          prompt.error(`${dbLabel} did not accept connections in time — check \`docker compose logs ${engine}\``);
          return 1;
        } else {
          prompt.warn(`${dbLabel} not reachable yet — continuing (migrations will surface the real error)`);
        }
      }

      // O compose de infra NÃO publica a 6379 no host (por design de
      // produção) — mas os apps do `start` rodam NO host e precisam dela.
      // Só recria o serviço quando a infra subiu agora (quem recusou o
      // passo não tem container recriado às costas).
      await ensureRedisOnHost(prompt, runner, cwd, record, {
        ...opts.infraWait,
        apply: startedRedis,
      });
    } else {
      prompt.warn('docker/compose not available — infrastructure step skipped');
      prompt.info('point DB_* in .env at your own PostgreSQL instance; REDIS_HOST=disabled runs without Redis (dev only, not written to .env)');
    }
  }

  // ---- 3. temas + banco: build compiled themes before synchronization ------
  // Theme synchronization validates dist/theme.css and the compiled SSR
  // artifact. The watcher performs its initial build, so it must start before
  // prepareDatabase rather than after the database seed.
  let stopThemeWatchers: (() => void) | undefined;
  const stopThemes = (): void => {
    stopThemeWatchers?.();
    stopThemeWatchers = undefined;
  };
  try {
    const cleanup = await hooks.startThemeWatchers?.();
    if (typeof cleanup === 'function') stopThemeWatchers = cleanup;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    prompt.error(`theme setup failed: ${message}`);
    return 1;
  }

  // ---- 4. banco: schema + seed + migrations -------------------------------
  try {
    await hooks.prepareDatabase();
  } catch (error) {
    stopThemes();
    const message = error instanceof Error ? error.message : String(error);
    prompt.error(`database setup failed: ${message}`);
    if (/ECONNREFUSED|ENOTFOUND|ETIMEDOUT|starting up|Connection terminated/i.test(message)) {
      prompt.info('the database is not reachable — rerun `okcms dev` and answer Yes to the infrastructure step,');
      prompt.info('or point DB_HOST/DB_PORT/DATABASE_URL in .env at a running PostgreSQL instance.');
    }
    return 1;
  }
  prompt.success('database ready (schema + seed + migrations)');

  // ---- 5. primeiro usuário (se o banco está vazio ou o hash é inválido) -------
  const hasUsers = await hooks.anyUserExists();
  if (!hasUsers) {
    prompt.info('no users yet — the first account becomes SUPER_ADMIN');
    let email = opts.email;
    let name = opts.name;
    let password = opts.password;
    if (interactive) {
      email = email ?? (await prompt.ask('Admin email', { validate: isEmail }));
      name = name ?? (await prompt.ask('Admin name', { validate: nonEmpty }));
      password =
        password ?? (await prompt.secret('Admin password (min 8 characters)', { validate: min8 }));
    }
    if (!email || !name || !password) {
      stopThemes();
      prompt.error('first user required — pass --email, --name and --password (non-TTY)');
      return 1;
    }
    await hooks.createUser({ email, name, password, role: 'SUPER_ADMIN' });
    prompt.success(`first user created: ${email} (SUPER_ADMIN)`);
  } else {
    // Usuários já existem: perguntar qual e-mail usar ou se deseja recriar/atualizar
    const firstUser = await hooks.getFirstUser();
    const existingEmail = firstUser?.email ?? '';

    if (opts.email) {
      // --email fornecido: verificar se já existe e oferecer redefinir senha
      const emailExists = await hooks.userExistsByEmail?.(opts.email);
      if (emailExists) {
        prompt.warn(`user ${opts.email} already exists — password reset requested`);
        if (interactive) {
          const reset = await prompt.confirm(
            `Reset password for existing user ${opts.email}?`,
            { defaultValue: true }
          );
          if (reset) {
            const password =
              opts.password ??
              (await prompt.secret('New password (min 8 characters)', { validate: min8 }));
            if (!password) {
              stopThemes();
              prompt.error('password required — pass --password (non-TTY)');
              return 1;
            }
            await hooks.resetUserPassword?.({ email: opts.email, password });
            prompt.success(`password reset for ${opts.email}`);
          } else {
            prompt.info(`skipping password reset for ${opts.email}`);
          }
        } else {
          const password = opts.password;
          if (!password) {
            stopThemes();
            prompt.error('password required — pass --password (non-TTY)');
            return 1;
          }
          await hooks.resetUserPassword?.({ email: opts.email, password });
          prompt.success(`password reset for ${opts.email}`);
        }
      } else {
        prompt.info(`user ${opts.email} not found — creating new user`);
        let name = opts.name;
        let password = opts.password;
        if (interactive) {
          name = name ?? (await prompt.ask('Admin name', { validate: nonEmpty }));
          password =
            password ?? (await prompt.secret('Admin password (min 8 characters)', { validate: min8 }));
        }
        if (!name || !password) {
          stopThemes();
          prompt.error('name and password required — pass --name and --password (non-TTY)');
          return 1;
        }
        await hooks.createUser({ email: opts.email, name, password, role: 'SUPER_ADMIN' });
        prompt.success(`user created: ${opts.email} (SUPER_ADMIN)`);
      }
    } else if (interactive) {
      // Sem --email e modo interativo: perguntar qual e-mail usar
      prompt.info(`existing user: ${existingEmail}`);
      const useExisting = await prompt.confirm(
        `Use existing user ${existingEmail}?`,
        { defaultValue: true }
      );
      if (useExisting) {
        prompt.info(`using existing user: ${existingEmail}`);
      } else {
        let email = await prompt.ask('New admin email', { validate: isEmail });
        let name = await prompt.ask('Admin name', { validate: nonEmpty });
        let password = await prompt.secret('Admin password (min 8 characters)', { validate: min8 });
        if (!email || !name || !password) {
          stopThemes();
          prompt.error('email, name and password required');
          return 1;
        }
        await hooks.createUser({ email, name, password, role: 'SUPER_ADMIN' });
        prompt.success(`user created: ${email} (SUPER_ADMIN)`);
      }
    } else {
      prompt.success('users already exist — user creation skipped');
    }
  }

  // ---- 5. apps -------------------------------------------------------------
  // The product runs as ONE process: API routes and the Admin SPA share the
  // API port, and the public theme is rendered on the same origin. The
  // ADMIN_PORT/WEB_PORT entries predate that topology and pointed at ports
  // nothing listens on, so the printed Admin URL 404'd.
  const config = loadProjectConfig(cwd);
  const origin = `http://localhost:${config.ports.api}`;
  const urls = [
    `API    ${origin}/api`,
    `Admin  ${origin}/admin`,
    `Web    ${origin}  (active theme)`,
  ];
  const finishNotStarted = (): void => {
    prompt.success('dev environment ready');
    prompt.info('start the apps with `okcms start` (or rerun `okcms dev`), then open:');
    for (const url of urls) prompt.info(`  ${url}`);
    prompt.info('deploying later? `okcms stop` first — dev processes hold the ports the containers need');
  };

  if (opts.skipStart === true) {
    stopThemes();
    finishNotStarted();
    return 0;
  }

  const { statusAll, stopAll } = await import('./runtime-state.js');
  const running = statusAll(cwd).filter((entry) => entry.alive);
  if (running.length > 0) {
    const restart = interactive
      ? await prompt.confirm(`${running.length} app(s) already running — restart them?`, {
          defaultValue: true,
        })
      : true;
    if (!restart) {
      stopThemes();
      prompt.info('kept as is — `okcms status` to inspect, `okcms stop` to stop');
      return 0;
    }
    stopAll('SIGTERM', cwd);
  }

  // Print the addresses BEFORE blocking on the child processes: `startApps`
  // never resolves while the apps are alive, so the old summary after it was
  // only reachable after Ctrl+C (and the theme URL was never shown).
  prompt.success('starting apps (API + Admin + Web + worker)');
  for (const url of urls) prompt.info(`  ${url}`);
  prompt.info('Ctrl+C stops the apps and returns to the wizard');

  await hooks.startApps();
  prompt.success('apps stopped');
  prompt.info('deploying later? `okcms stop` first — dev processes hold the ports the containers need');
  return 0;
}

/**
 * Completa apenas as chaves ausentes/vazias: required sem valor recebe
 * segredo gerado; o resto recebe o default do schema. Respeita `when`
 * (ex.: DB_PASSWORD não existe quando o projeto usa DATABASE_URL).
 * Devolve as chaves preenchidas (nunca os valores).
 */
export function fillMissingEnv(env: EnvFile, opts: { force?: boolean } = {}): string[] {
  const record = env.toRecord();
  const filled: string[] = [];
  const force = opts.force === true;

  for (const field of ENV_FIELDS) {
    if (!force && (record[field.key] ?? '').trim() !== '') continue;
    if (field.when && !field.when(record)) continue;

    if (field.required) {
      // JWT_KEYS is an RS256 key set, not an opaque secret: generate a real
      // pair so the generated .env boots and signs/verifies consistently.
      record[field.key] = field.key === 'JWT_KEYS' ? generateJwtKeysValue() : generateSecret(48);
      filled.push(field.key);
    } else if (field.default !== undefined) {
      record[field.key] = field.default;
      filled.push(field.key);
    }
  }

  for (const key of filled) env.set(key, record[key]!);
  return filled;
}

/**
 * Obtém as portas publicadas pelos containers do projeto de infraestrutura (okcms).
 * Retorna um Set com as portas do host que estão sendo usadas pelos nossos containers.
 */
async function getInfraProjectPorts(runner: Runner): Promise<Set<number>> {
  const ports = new Set<number>();
  try {
    // docker ps --filter "label=com.docker.compose.project=okcms" --format "{{.Ports}}"
    const result = runner('docker', ['ps', '--filter', `label=com.docker.compose.project=${INFRA_PROJECT}`, '--format', '{{.Ports}}'], { timeoutMs: 5000 });
    if (result.ok) {
      const lines = result.stdout.trim().split('\n').filter(Boolean);
      for (const line of lines) {
        // Formato típico: "127.0.0.1:5432->5432/tcp, 5432/tcp"
        // Extrair a porta do host (antes de ->)
        const matches = line.matchAll(/(\d{1,5})(?=->)/g);
        for (const match of matches) {
          const portStr = match[1];
          if (portStr) {
            const port = parseInt(portStr, 10);
            if (!isNaN(port)) ports.add(port);
          }
        }
      }
    }
  } catch {
    // Se falhar, retorna set vazio (não bloqueia a verificação normal)
  }
  return ports;
}

/**
 * Verifica se uma porta está disponível e, se não, tenta a próxima porta disponível.
 * Tenta até maxAttempts portas diferentes antes de desistir.
 */
async function findAvailablePort(startPort: number, runner: Runner): Promise<number> {
  // Obter portas usadas pelo nosso projeto de infra uma vez
  const infraPorts = await getInfraProjectPorts(runner);

  for (let port = startPort; port < startPort + 100; port++) {
    const isAvailable = await isPortAvailable(port, runner, infraPorts);
    if (isAvailable) return port;
  }
  // Se nenhuma porta estiver disponível, retornar a porta original e deixar o docker falhar com erro claro
  return startPort;
}

/**
 * Verifica se uma porta está disponível tentando fazer uma conexão TCP.
 * Se a conexão for recusada, a porta está disponível.
 * Ignora portas que estão sendo usadas pelos nossos próprios containers do projeto infra.
 */
async function isPortAvailable(port: number, runner: Runner, infraPorts: Set<number>): Promise<boolean> {
  // Se a porta está sendo usada pelo nosso próprio projeto de infraestrutura,
  // considerar como disponível (já é nossa)
  if (infraPorts.has(port)) {
    return true;
  }

  // Tentar conectar na porta - se recusar, está disponível
  try {
    const result = runner('docker', ['run', '--rm', '--net=host', 'alpine:3.18', 'nc', '-z', 'localhost', port.toString()], { timeoutMs: 2000 });
    // Se o nc falhar (código != 0), a porta está disponível
    return !result.ok;
  } catch {
    return true; // Se não conseguir rodar o container, assumir que está disponível
  }
}
