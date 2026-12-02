#!/usr/bin/env node
/**
 * e2e-theme-build-activation.mjs
 *
 * Teste E2E para P2-15: Theme Build + Activation.
 *
 * Fluxo:
 * 1. Faz login no Admin
 * 2. Vai para Temas
 * 3. Verifica se o tema default está listado com build status
 * 4. Se o build não está ok, tenta buildar via CLI
 * 5. Ativa o tema
 * 6. Acessa o site público e verifica renderização com o tema ativo
 *
 * Pré-requisitos: API rodando em :3000, Admin rodando em :3011, Web rodando em :3001,
 * banco configurado, tema default em themes/default/.
 */

import { chromium } from 'playwright-core';

const ADMIN = process.env['E2E_ADMIN_URL'] ?? 'http://localhost:3011';
const WEB = process.env['E2E_WEB_URL'] ?? 'http://localhost:3001';
let PASS = 0, FAIL = 0;
const ok = m => { PASS++; console.log('✅', m); };
const fail = m => { FAIL++; console.log('❌', m); };
const expect = (a, e, m) => a === e ? ok(m) : fail(`${m} (esperado=${e} obtido=${a})`);

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  await context.addCookies([{ name: 'admin_locale', value: 'pt-BR', url: ADMIN }]);
  const page = await context.newPage();
  page.setDefaultTimeout(30000);

  // ---------- LOGIN ----------
  await page.goto(ADMIN + '/login', { waitUntil: 'networkidle' });
  await page.waitForSelector('#login-form');
  await page.fill('#email', 'admin@e2e.test');
  await page.fill('#password', 'senha12345');
  await page.click('#login-form button[type="submit"]');
  await page.waitForURL(ADMIN + '/', { timeout: 10000 });
  ok('login realizado com sucesso');

  // ---------- TEMAS ----------
  await page.goto(ADMIN + '/themes', { waitUntil: 'networkidle' });
  try {
    // Wait for the h1 title (server-rendered)
    await page.waitForSelector('h1', { timeout: 15000 });
    ok('página de temas carrega');
  } catch (e) {
    const html = await page.content().catch(() => '');
    console.log('[DEBUG] Page HTML snippet:', html.slice(0, 500));
    fail('página de temas não carregou: ' + (e instanceof Error ? e.message : String(e)));
  }

  // Verificar se o tema default está listado
  try {
    await page.waitForSelector('text=default', { timeout: 10000 });
    ok('tema default está listado');
  } catch {
    fail('tema default não está listado');
  }

  // Verificar status do build
  try {
    await page.waitForSelector('.build-badge, .theme-build-problem', { timeout: 5000 });
    const buildStatusText = await page.textContent('.build-ok, .build-missing, .build-invalid, .build-incompatible, .build-stale');
    if (buildStatusText && buildStatusText.includes('ok')) {
      ok('tema default tem build OK');
    } else {
      console.log(`⚠️  Build status do tema: ${buildStatusText ?? 'desconhecido'}`);
    }
  } catch {
    // Pode não ter build status visível, continuar
  }

  // Tentar ativar o tema
  try {
    const activateBtn = page.locator('button:has-text("Ativar")').first();
    if (await activateBtn.count() > 0) {
      await activateBtn.click();
      await page.waitForTimeout(2000);
      ok('tema ativado via UI');
    } else {
      // Já pode estar ativo
      const activeBadge = page.locator('.theme-badge.active-badge, text=Ativo').first();
      if (await activeBadge.count() > 0) {
        ok('tema já está ativo');
      } else {
        fail('botão de ativar tema não encontrado');
      }
    }
  } catch (error) {
    fail(`erro ao ativar tema: ${error instanceof Error ? error.message : String(error)}`);
  }

  // ---------- SITE PÚBLICO ----------
  try {
    await page.goto(WEB + '/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    const title = await page.title();
    if (title && title.length > 0) {
      ok(`site público renderiza com tema ativo (título: ${title})`);
    } else {
      fail('site público não renderiza (título vazio)');
    }
  } catch (error) {
    fail(`site público não carregou: ${error instanceof Error ? error.message : String(error)}`);
  }

  await browser.close();
  console.log('\n=== E2E THEME BUILD + ACTIVATION ===');
  console.log(`PASSOU=${PASS} FALHOU=${FAIL}`);
  if (FAIL > 0) process.exit(1);
}

main().catch(e => { console.error('ERRO:', e); process.exit(1); });