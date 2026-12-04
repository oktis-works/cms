// @oktis-works/cms - Wizard: entrevista de env (campos essenciais, explicativa)

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough, Writable } from 'node:stream';

import { runEnvInterview } from './wizard-env.js';
import { catalogFor } from './wizard-i18n.js';
import { ENV_FIELDS, ENV_SECTIONS } from './env-schema.js';
import { RATE_LIMIT_DEFAULTS } from '../server/config/index.js';
import { isJwtKeysConfigured } from './jwt-keys.js';
import { Prompt, type PromptIO } from './prompt.js';

let dir: string;
/** A entrevista sincroniza process.env ao salvar — restaura entre testes. */
let envSnapshot: NodeJS.ProcessEnv;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'okcms-wizenv-'));
  envSnapshot = { ...process.env };
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
  for (const key of Object.keys(process.env)) {
    if (!(key in envSnapshot)) delete process.env[key];
  }
  Object.assign(process.env, envSnapshot);
});

function fakeIO(lines: string[]): PromptIO & { out: () => string } {
  const input = new PassThrough();
  const chunks: string[] = [];
  const output = new Writable({
    write(chunk, _enc, cb): void {
      chunks.push(String(chunk));
      cb();
    },
  });
  setImmediate(() => input.end(`${lines.join('\n')}\n`));
  return { input, output, isTTY: true, out: () => chunks.join('') };
}

const SEED_JWT_KEYS =
  '{"currentKid":"kid-1","keys":{"kid-1":{"privateKey":"MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQCem7X3hY0KXV3ghsbyVfwyc33z5tEgelxqYy1yD4lxEe_abX7OfTB3VWqbtWzB7fjDimDey9AQp_T0Gk-2MX5Ti645s2vp1tuCGwlgrhS5fNrkRib4X9PpdTSfAsmGif1OQeFmEieyZhNrwxG6xh-HZF8cUYCpyEpcd3xVR2AYez0z3X1In89Rny1cH-WTWxnDXrTX2lRzdAkdQzq-y-7z9b6-PVuYaom9qtlQxckMOc5AjJEdzIUMpbrS5qZ36fEHV3AJc9e_TxkxIDLAKtU36V7TxH5eOmm-pmPGjDuXsKWvDCxVUqaKcOId0IlzJc3XUCdbL8OKdF3DPXx-mRGFAgMBAAECggEAJSSa5wXQAzrdNqzpXyvyvQ_d0aXemIf_J2zlYh4wVhnYvSLCPPIFTRTkO-WvO_USOhyoVdSN-7CRhS66NxT9G-yMlvelEGRgEGZrekgaE1whWK7zBlxOoI_xjEFXV1nuR4rXEZOz1yvfZW-Psdke3hKL0XJmupvsih3zMHdgEis_mHYZrSj7-DqpuQlIr643w8LHd2HhhB5nb-eBgjZuktHK35CbUiog2KngklBf3KMch2F5Mw0t3d2cZdsnrLLG5S-4jc0LKr1bfMiVxjMNYp7LPBNTT4UpN_w4sEYVgOAcDELtUpXdCO182XzGnb3A5y70ML52S2aY86lpL0jxCwKBgQDWf75Q-Od3YXSqxgeGRt8ITdUO8gF0M3iZ9mLnMA2N1rxCFxqbYRII8la2VtLBjCpctlGcTj4DbREiJevzd2r9Yt1I1dx9iF2hqqfubm1sLsHVoQiIOFG5L6xHRMj106QzeqIj5Ed4cfia4jc270_8_xIj6K7PFL6iDNZ7Sc6GCwKBgQC9S6q1mAJzn7ClItfMoUe-QilsnX2nR1CAos2WbM8HoPnGBfaXgOgLc8U1Q1fiKUxqVY_5YXgW5wW1hDH6Ht8WNF4I2fmZfIQfxsmfsFyHsPAgaCBtsqyJaFRy2iv-qr4onzwgpxnqQI93rlT05ZeJp4vyFpONgNiDlmdS_phQrwKBgCfWmfZYBEV76Ds_hG5AA3R7YDLiZ7q5RJDz3fKqThol49kyiVKKeNsIh2pePc6MxeFqS0YIkiP4wdHh0Szq5QgisI6yib0W8qzwETiLce9Bz-ZpfjgunZ8TZ5_k-p4NrNWS1UJtR4jrQg0iLrcZQ3XtueTJdo4ngDCAyeUkFCN5AoGAK6hm78jmT9p1uDBoCwbrcAL8YNOV5l25QGHL_rSLrxu-X6CCdgDCA9ookpc8jqmtuRyQvxhuxQF1PJ8Hk8NI-msLgQkc2vxv0JBdchoPzS_Owfqh-ArsZiiMyYxt9ydUAjRvfqxreq53KEgpye2l3Jaq3SO91jXwObEXlXmokXsCgYEAtF6TgTV-R-HwtMsotxiOalGyiWB1WWIaHUHKZUMp0E-R5jQwG9j-G4wnNdBJEgSF8qn4aRfnTQ5I9gyb-2tJIvSB2qaWVSWXFXshadI-NkRCuRTvWX71qD5PTVMNDlyd4UiWaRJOMIt0k9FP631gnikBBTg-1Mt8rk196j6hOwM","publicKey":"MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAnpu194WNCl1d4IbG8lX8MnN98-bRIHpcamMtcg-JcRHv2m1-zn0wd1Vqm7Vswe34w4pg3svQEKf09BpPtjF-U4uuObNr6dbbghsJYK4UuXza5EYm-F_T6XU0nwLJhon9TkHhZhInsmYTa8MRusYfh2RfHFGAqchKXHd8VUdgGHs9M919SJ_PUZ8tXB_lk1sZw16019pUc3QJHUM6vsvu8_W-vj1bmGqJvarZUMXJDDnOQIyRHcyFDKW60uamd-nxB1dwCXPXv08ZMSAywCrVN-le08R-XjppvqZjxow7l7ClrwwsVVKminDiHdCJcyXN11AnWy_DinRdwz18fpkRhQIDAQAB","createdAt":1796142297982}}}';

function writeEnv(contents: string): void {
  writeFileSync(join(dir, '.env'), contents);
}

function readEnv(): string {
  return readFileSync(join(dir, '.env'), 'utf-8');
}

/**
 * Monta as respostas linha a linha NA ORDEM EXATA em que a entrevista pergunta.
 * Reimplementa o mesmo filtro `when` da entrevista, partindo do MESMO record
 * inicial (o conteúdo do .env que o teste acabou de escrever) — senão uma
 * resposta desalinha quando um campo condicional é pulado.
 */
function answersFor(overrides: Record<string, string>, finalConfirm?: 'y' | 'n'): string[] {
  const record: Record<string, string> = {};
  let seed = '';
  try {
    seed = readFileSync(join(dir, '.env'), 'utf-8');
  } catch {
    // sem .env ainda: entrevista parte de um registro vazio
  }
  for (const line of seed.split('\n')) {
    const idx = line.indexOf('=');
    if (idx > 0) record[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
  }
  const lines: string[] = [];

  // O wizard agora só pergunta campos ESSENCIAIS (essential: true) + os
  // selects de engine e mode. Restante é configurado com okcms config.

  for (const section of ENV_SECTIONS) {
    if (section.id === 'database') {
      // 1. Engine select (1 resposta: '1'=postgres)
      const engine = overrides['DB_ENGINE'] ?? '1';
      lines.push(engine);
      record['DB_ENGINE'] = 'postgres';

      // 2. Mode select (1 resposta: '1'=connectionString, '2'=individual)
      const mode = overrides['DB_MODE'] ?? '2';
      lines.push(mode);
      if (mode === '1') {
        record['DATABASE_URL'] = overrides['DATABASE_URL'] ?? 'postgresql://user:pass@host:5432/db';
        record['__db_mode'] = 'connectionString';
      } else {
        record['__db_mode'] = 'individual';
      }

      // 3. Campos database ESSENCIAIS (DB_ENGINE e DATABASE_URL excluídos)
      for (const field of ENV_FIELDS) {
        if (field.section !== 'database') continue;
        if (!field.essential) continue;
        if (field.when && !field.when(record)) continue;
        if (field.key === 'DB_ENGINE') continue; // já tratado pelo engine select
        if (field.key === 'DATABASE_URL') continue; // filtrado no modo individual

        const answer = overrides[field.key] ?? '';
        lines.push(answer);
        if (answer !== '') record[field.key] = answer;
      }
    } else {
      for (const field of ENV_FIELDS) {
        if (field.section !== section.id) continue;
        if (!field.essential) continue;
        if (field.when && !field.when(record)) continue;

        if (field.key === 'JWT_KEYS' && !isJwtKeysConfigured(record['JWT_KEYS'] ?? '')) {
          const gen = overrides['JWT_KEYS_GENERATE'] ?? '';
          lines.push(gen);
          const declined = ['n', 'no'].includes(gen.trim().toLowerCase());
          if (declined) {
            lines.push(overrides['JWT_KEYS'] ?? '');
            if ((overrides['JWT_KEYS'] ?? '') !== '') record['JWT_KEYS'] = overrides['JWT_KEYS']!;
          } else {
            record['JWT_KEYS'] = SEED_JWT_KEYS;
          }
          continue;
        }

        const answer = overrides[field.key] ?? '';
        lines.push(answer);
        if (answer !== '') record[field.key] = answer;
      }
    }
  }

  if (finalConfirm) lines.push(finalConfirm);
  return lines;
}

// ---------------------------------------------------------------------------

describe('catalog completeness', () => {
  it('pt and en catalogs define the same keys', () => {
    const en = catalogFor('en') as unknown as Record<string, unknown>;
    const pt = catalogFor('pt') as unknown as Record<string, unknown>;
    expect(Object.keys(pt).sort()).toEqual(Object.keys(en).sort());
  });
});

describe('ENV_FIELDS sizing', () => {
  it('has 54 fields across 10 sections (rate-limit classes + auth cookie fields)', () => {
    expect(ENV_FIELDS.length).toBe(54);
    expect(ENV_SECTIONS.length).toBe(10);
  });
});

describe('defaults de rate limit (fonte única: @oktis-works/config)', () => {
  const byKey = (key: string): string | undefined =>
    ENV_FIELDS.find((field) => field.key === key)?.default;

  it('o wizard grava exatamente os defaults que a API usa', () => {
    // Regra contra drift: o wizard não pode escrever 100 enquanto o código
    // assume 300 — foi assim que o .env saía com um budget 3x menor que o
    // esperado e o admin estourava o limite carregando o dashboard.
    expect(byKey('RATE_LIMIT_WINDOW_SECONDS')).toBe(String(RATE_LIMIT_DEFAULTS.windowSeconds));
    expect(byKey('RATE_LIMIT_MAX')).toBe(String(RATE_LIMIT_DEFAULTS.max));
    expect(byKey('RATE_LIMIT_AUTH_MAX')).toBe(String(RATE_LIMIT_DEFAULTS.authMax));
    expect(byKey('RATE_LIMIT_LOGIN_MAX')).toBe(String(RATE_LIMIT_DEFAULTS.loginMax));
    expect(byKey('RATE_LIMIT_LOGIN_WINDOW_SECONDS')).toBe(String(RATE_LIMIT_DEFAULTS.loginWindowSeconds));
  });

  it('não existe mais a chave antiga RATE_LIMIT_WINDOW_MS (alias só no parser)', () => {
    expect(ENV_FIELDS.some((field) => field.key === 'RATE_LIMIT_WINDOW_MS')).toBe(false);
  });
});

describe('menu hint (real question count)', () => {
  it('shows the questions the interview will really ask — not the schema size', async () => {
    writeEnv('NODE_ENV=development\n');
    const io = fakeIO(['2']); // 2ª opção = skip; capturamos só o hint do menu
    const prompt = new Prompt(io);

    await runEnvInterview({ prompt, catalog: catalogFor('en'), cwd: dir }, { skipOption: true });
    const output = io.out();
    prompt.close();

    // .env sem DATABASE_URL: engine + mode + (DB_HOST, DB_PORT, DB_NAME,
    // DB_USER, DB_PASSWORD) + REDIS_HOST + JWT_KEYS = 9 perguntas — nunca 48
    expect(output).toContain('9 field(s) in this section');
    expect(output).not.toContain('48 field(s)');
  });

  it('counts fewer questions when DATABASE_URL already hides the individual fields', async () => {
    writeEnv('DATABASE_URL=postgresql://user:pass@localhost:5432/db\n');
    const io = fakeIO(['2']);
    const prompt = new Prompt(io);

    await runEnvInterview({ prompt, catalog: catalogFor('en'), cwd: dir }, { skipOption: true });
    const output = io.out();
    prompt.close();

    // engine + mode + REDIS_HOST + JWT_KEYS = 4 (os 5 individuais têm
    // when: !DATABASE_URL e o DATABASE_URL some no modo individual)
    expect(output).toContain('4 field(s) in this section');
  });
});

describe('runEnvInterview', () => {
  it('offers the skip option when used inside a guided flow', async () => {
    writeEnv('NODE_ENV=development\n');
    const io = fakeIO(['2']); // 2ª opção do menu = skip
    const prompt = new Prompt(io);

    const result = await runEnvInterview(
      { prompt, catalog: catalogFor('en'), cwd: dir },
      { skipOption: true }
    );
    prompt.close();

    expect(result.status).toBe('nothing');
    expect(readEnv()).toBe('NODE_ENV=development\n');
  });

  it('keeps everything when the user presses Enter on a complete .env', async () => {
    writeEnv(
      [
        'NODE_ENV=development',
        'DB_PASSWORD=postgres',
        'DB_ENGINE=postgres',
        `JWT_KEYS=${SEED_JWT_KEYS}`,
        '',
      ].join('\n')
    );
    const io = fakeIO(answersFor({}));
    const prompt = new Prompt(io);

    const result = await runEnvInterview({ prompt, catalog: catalogFor('en'), cwd: dir });
    prompt.close();

    expect(result.status).toBe('nothing');
    expect(readEnv()).toContain('DB_PASSWORD=postgres');
  });

  it('writes a changed DB_HOST after confirming the summary', async () => {
    writeEnv(
      [
        'NODE_ENV=development',
        'DB_HOST=db.local',
        'DB_PASSWORD=postgres',
        'DB_ENGINE=postgres',
        `JWT_KEYS=${SEED_JWT_KEYS}`,
        '',
      ].join('\n')
    );
    const io = fakeIO(answersFor({ DB_HOST: 'db.remoto' }, 'y'));
    const prompt = new Prompt(io);

    const result = await runEnvInterview({ prompt, catalog: catalogFor('en'), cwd: dir });
    prompt.close();

    expect(result.status).toBe('saved');
    expect(result.changed).toContain('DB_HOST');
    expect(readEnv()).toContain('DB_HOST=db.remoto');
    // salvar NÃO deixa o processo com snapshot antigo: os filhos spawnados
    // pelo menu (okcms dev) herdam o valor recém-gravado da .env da raiz
    expect(process.env['DB_HOST']).toBe('db.remoto');
  });

  it('discards everything when the summary is not confirmed', async () => {
    writeEnv(
      [
        'NODE_ENV=development',
        'DB_HOST=db.local',
        'DB_PASSWORD=postgres',
        'DB_ENGINE=postgres',
        `JWT_KEYS=${SEED_JWT_KEYS}`,
        '',
      ].join('\n')
    );
    const io = fakeIO(answersFor({ DB_HOST: 'db.remoto' }, 'n'));
    const prompt = new Prompt(io);

    const result = await runEnvInterview({ prompt, catalog: catalogFor('en'), cwd: dir });
    prompt.close();

    expect(result.status).toBe('cancelled');
    expect(readEnv()).toContain('DB_HOST=db.local');
    expect(readEnv()).not.toContain('DB_HOST=db.remoto');
  });

  it('masks a secret in the review summary (never echoes the typed value)', async () => {
    writeEnv(
      [
        'NODE_ENV=development',
        'DB_PASSWORD=postgres-antiga',
        'DB_ENGINE=postgres',
        `JWT_KEYS=${SEED_JWT_KEYS}`,
        '',
      ].join('\n')
    );
    const typed = 'nova-senha-em-producao-123';
    const io = fakeIO(answersFor({ DB_PASSWORD: typed }, 'y'));
    const prompt = new Prompt(io);

    const result = await runEnvInterview({ prompt, catalog: catalogFor('en'), cwd: dir });
    const output = io.out();
    prompt.close();

    expect(result.status).toBe('saved');
    expect(result.changed).toContain('DB_PASSWORD');
    // o valor digitado de um secret NUNCA aparece no eco (mascarado no summary)
    expect(output).not.toContain(typed);
    expect(readEnv()).toContain('DB_PASSWORD=');
  });

  it('does not materialize a key when the default is accepted (Enter on empty)', async () => {
    // obrigatórios semeados (senão a entrevista re-pergunta); REDIS_PORT tem
    // default e não é obrigatório: Enter não deve gravar a chave
    writeEnv(
      [
        'NODE_ENV=development',
        'DB_PASSWORD=postgres',
        'DB_ENGINE=postgres',
        `JWT_KEYS=${SEED_JWT_KEYS}`,
        '',
      ].join('\n')
    );
    const io = fakeIO(answersFor({}));
    const prompt = new Prompt(io);

    const result = await runEnvInterview({ prompt, catalog: catalogFor('en'), cwd: dir });
    prompt.close();

    expect(result.status).toBe('nothing');
    expect(readEnv()).not.toContain('REDIS_PORT=');
  });

  it('runs from a missing .env without crashing (starts empty)', async () => {
    // sem .env: respondemos os 2 obrigatórios e descartamos no fim
    const io = fakeIO(
      answersFor({ DB_ENGINE: '1', DB_PASSWORD: 'senha-forte-qualquer-123', JWT_KEYS: SEED_JWT_KEYS }, 'n')
    );
    const prompt = new Prompt(io);

    const result = await runEnvInterview({ prompt, catalog: catalogFor('pt'), cwd: dir });
    prompt.close();

    expect(['saved', 'cancelled', 'nothing']).toContain(result.status);
  });
});
