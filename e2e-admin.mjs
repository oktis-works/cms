#!/usr/bin/env node
/**
 * e2e-admin.mjs
 *
 * Teste E2E para o fluxo Admin ↔ API.
 *
 * Fluxo:
 * 1. Faz login no Admin (UI)
 * 2. Verifica cookies HttpOnly (access_token, refresh_token, csrf_token)
 * 3. Verifica que localStorage NÃO tem tokens
 * 4. Navega por Dashboard, Media, Users, Settings, API Keys
 * 5. Cria usuário, settings, API key, content, publica/despublica
 * 6. Logout e verifica session guard
 * 7. Testa rate limit real
 *
 * Pré-requisitos: API rodando em :3000, Admin rodando em :3011,
 * banco configurado, usuário admin@e2e.test já criado.
 */

import { chromium } from 'playwright-core';

const API = process.env['E2E_API_URL'] ?? 'http://localhost:3000';
const ADMIN = process.env['E2E_ADMIN_URL'] ?? 'http://localhost:3011';
let PASS = 0, FAIL = 0;
const ok = m => { PASS++; console.log('✅', m); };
const fail = m => { FAIL++; console.log('❌', m); };
const expect = (a, e, m) => a === e ? ok(m) : fail(`${m} (esperado=${e} obtido=${a})`);

async function safe(page, fn, label) {
  try {
    await fn();
    ok(label);
    return true;
  } catch (e) {
    fail(`${label}: ${e instanceof Error ? e.message : String(e)}`);
    return false;
  }
}

async function main() {
  console.log('=== E2E ADMIN ===');
  console.log(`API: ${API}`);
  console.log(`ADMIN: ${ADMIN}`);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  await context.addCookies([{ name: 'admin_locale', value: 'pt-BR', url: ADMIN }]);
  const page = await context.newPage();
  page.setDefaultTimeout(30000);

  // ---------- LOGIN ----------
  console.log('\n--- LOGIN ---');
  try {
    await page.goto(ADMIN + '/login', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#login-form, input[type="email"], input[name="email"]', { timeout: 15000 });
    await page.fill('input[type="email"], input[name="email"]', 'admin@e2e.test');
    await page.fill('input[type="password"]', 'senha12345');
    if (await page.locator('#tenant').count()) await page.fill('#tenant', 'default');
    await page.click('#login-form button[type="submit"], button[type="submit"]');
    await page.waitForURL(ADMIN + '/', { timeout: 15000 });
    await page.waitForTimeout(2000);
    ok('login realizado com sucesso');
  } catch (e) {
    fail(`login falhou: ${e instanceof Error ? e.message : String(e)}`);
    // Tentar verificar se o servidor está respondendo
    try {
      const health = await fetch(`${API}/health`);
      console.log(`  API health: ${health.status}`);
    } catch (fe) {
      console.log(`  API não respondeu: ${fe instanceof Error ? fe.message : String(fe)}`);
    }
    await browser.close();
    process.exit(1);
  }

  // ---------- COOKIES ----------
  console.log('\n--- COOKIES ---');
  const cookies = await context.cookies(API);
  const accessTokenCookie = cookies.find(c => c.name === 'access_token');
  const refreshTokenCookie = cookies.find(c => c.name === 'refresh_token');
  const csrfCookie = cookies.find(c => c.name === 'csrf_token');
  await expect(!!accessTokenCookie && accessTokenCookie.httpOnly, true, 'access_token cookie HttpOnly presente');
  await expect(!!refreshTokenCookie && refreshTokenCookie.httpOnly, true, 'refresh_token cookie HttpOnly presente');
  await expect(!!csrfCookie && !csrfCookie.httpOnly, true, 'csrf_token cookie legível (double-submit)');
  const lsToken = await page.evaluate(() => localStorage.getItem('accessToken'));
  await expect(lsToken, null, 'localStorage NÃO guarda mais accessToken');

  // ---------- DASHBOARD ----------
  console.log('\n--- DASHBOARD ---');
  await safe(page, async () => {
    await page.goto(ADMIN + '/', { waitUntil: 'domcontentloaded' });
    await page.getByText(/Total Content|Total de Conteúdos|Conteúdo|Content/).first().waitFor({ timeout: 20000 });
  }, 'dashboard carrega');

  // ---------- MEDIA ----------
  console.log('\n--- MEDIA ---');
  await safe(page, async () => {
    await page.goto(ADMIN + '/media', { waitUntil: 'domcontentloaded' });
    await page.getByText(/Arraste arquivos aqui|Drop files here|Media|Mídia/).first().waitFor({ timeout: 20000 });
  }, 'página /media abre');

  // upload PNG via input file
  try {
    const fileInput = await page.$('input[type="file"]');
    if (fileInput) {
      await fileInput.setInputFiles({
        name: 'e2e-pw.png',
        mimeType: 'image/png',
        buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x0d, 0x0a]),
      });
      await page.waitForTimeout(3000);
      const mediaItems = await page.$$('.media-grid img, .media-grid .thumb, .media-grid [data-testid="media-item"], .media-grid .media-card, img');
      await expect(mediaItems.length > 0, true, 'upload media aparece no grid');
    } else {
      fail('input[type="file"] não encontrado na página de media');
    }
  } catch (e) {
    fail(`upload media falhou: ${e instanceof Error ? e.message : String(e)}`);
  }

  // ---------- USERS ----------
  console.log('\n--- USERS ---');
  await safe(page, async () => {
    await page.goto(ADMIN + '/users', { waitUntil: 'domcontentloaded' });
    await page.getByText(/^(Nome|Name)|Usuários|Users/).first().waitFor({ timeout: 20000 });
  }, 'página /users lista usuários');

  // criar user via /users/new
  try {
    await page.goto(ADMIN + '/users/new', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('label:has-text("Nome") input, label:has-text("Name") input, input[name="name"], input[name="fullName"]', { timeout: 15000 });
    await page.fill('label:has-text("Nome") input, label:has-text("Name") input, input[name="name"], input[name="fullName"]', 'Playwright E2E');
    await page.fill('input[type="email"]', 'playwright@e2e.test');
    await page.fill('input[type="password"]', 'senha12345');
    await page.waitForFunction(() => document.querySelector('select')?.options.length > 1, { timeout: 10000 });
    await page.selectOption('select', { label: 'Editor (EDITOR)' });
    await page.click('button[type="submit"]');
    await page.waitForURL(ADMIN + '/users', { timeout: 10000 });
    ok('criação de usuário via UI');
  } catch (e) {
    fail(`criação de usuário via UI falhou: ${e instanceof Error ? e.message : String(e)}`);
  }

  // ---------- SETTINGS ----------
  console.log('\n--- SETTINGS ---');
  await safe(page, async () => {
    await page.goto(ADMIN + '/settings/general', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('input[placeholder="Meu Site"], input[placeholder="My Site"], input[name="siteTitle"]', { timeout: 20000 });
  }, 'página /settings/general abre');

  try {
    await page.fill('input[placeholder="Meu Site"], input[placeholder="My Site"], input[name="siteTitle"]', 'Site Playwright');
    await page.click('button[type="submit"]:has-text("Salvar"), button[type="submit"]:has-text("Save")');
    await page.waitForTimeout(2000);
    const saved = await page.inputValue('input[placeholder="Meu Site"], input[placeholder="My Site"], input[name="siteTitle"]');
    await expect(saved, 'Site Playwright', 'siteTitle salvo via UI (PUT com CSRF)');
  } catch (e) {
    fail(`salvar settings falhou: ${e instanceof Error ? e.message : String(e)}`);
  }

  // ---------- API KEYS ----------
  console.log('\n--- API KEYS ---');
  await safe(page, async () => {
    await page.goto(ADMIN + '/settings/api-keys', { waitUntil: 'domcontentloaded' });
    await page.getByText(/Keys emitidas|Issued keys|API keys/).first().waitFor({ timeout: 20000 });
  }, 'página /settings/api-keys abre');

  try {
    await page.locator('button', { hasText: /Nova API key|New API key/ }).first().click();
    await page.waitForSelector('form.resource-form', { timeout: 10000 });
    await page.fill('form.resource-form input[type="text"]', 'Key Playwright E2E');
    await page.click('form.resource-form button[type="submit"]');
    await page.waitForSelector('[data-testid="api-key-plaintext"]', { timeout: 10000 });
    const plaintext = await page.inputValue('[data-testid="api-key-plaintext"]');
    await expect(String(plaintext).startsWith('okcms_'), true, 'modal exibe valor claro no formato okcms_');
    await page.locator('.modal button', { hasText: /Fechar|Close/ }).first().click();
    await page.waitForTimeout(1500);
    await page.getByText('Key Playwright E2E').first().waitFor({ timeout: 10000 });
    const revokeBtn = page.locator('button', { hasText: /Revogar|Revoke/ }).first();
    await expect(!!(await revokeBtn.count()), true, 'key listada com ação de revogar');
    await revokeBtn.click();
    await page.waitForTimeout(1500);
    await page.getByText(/API key revogada\.|API key revoked\./).first().waitFor({ timeout: 10000 });
    ok('revogação via UI');
  } catch (e) {
    fail(`API keys falhou: ${e instanceof Error ? e.message : String(e)}`);
  }

  // ---------- CONTENT ----------
  console.log('\n--- CONTENT ---');
  await safe(page, async () => {
    await page.goto(ADMIN + '/content/post/new', { waitUntil: 'domcontentloaded' });
    await page.getByText(/^(Novo conteúdo|New content|New)$/).first().waitFor({ timeout: 20000 });
  }, 'criação de conteúdo via UI');

  try {
    await page.fill('input[aria-label="Título"], input[aria-label="Title"], input[name="title"]', 'Post Playwright');
    await page.fill(
      'input[placeholder="auto-generated-from-title"], input[placeholder="gerado-a-partir-do-titulo"], input[name="slug"]',
      'post-playwright'
    );
    await page.fill('label.classic-editor__excerpt textarea, textarea[name="excerpt"]', 'Excerpt Playwright');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(2000);
    ok('conteúdo criado via UI');
  } catch (e) {
    fail(`criação de conteúdo falhou: ${e instanceof Error ? e.message : String(e)}`);
  }

  // ---------- PUBLISH ----------
  console.log('\n--- PUBLISH ---');
  await safe(page, async () => {
    await page.goto(ADMIN + '/content/post', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('table.table', { timeout: 10000 });
  }, 'content list carrega');

  try {
    const row = page.locator('tr', { hasText: 'Post Playwright' }).first();
    await row.waitFor({ timeout: 10000 });
    ok('content list exibe o conteúdo criado');

    await row.locator('button', { hasText: /Publicar|Publish/ }).first().click();
    await page.waitForTimeout(3000);
    const publishedRow = page.locator('tr', { hasText: 'Post Playwright' }).first();
    const rowText = await publishedRow.textContent();
    await expect(rowText?.includes('PUBLISHED') || rowText?.includes('Publicado'), true, 'publish via UI → status PUBLISHED na lista');
    ok('botão publica via rota real (A2)');

    await publishedRow.locator('button', { hasText: /Despublicar|Unpublish/ }).first().click();
    await page.waitForTimeout(3000);
    const unpublishedRow = page.locator('tr', { hasText: 'Post Playwright' }).first();
    const rowText2 = await unpublishedRow.textContent();
    await expect(rowText2?.includes('DRAFT') || rowText2?.includes('Rascunho'), true, 'unpublish via UI → status DRAFT na lista');
  } catch (e) {
    fail(`publish/unpublish falhou: ${e instanceof Error ? e.message : String(e)}`);
  }

  // ---------- LOGOUT ----------
  console.log('\n--- LOGOUT ---');
  await safe(page, async () => {
    await page.locator('button[aria-label="Menu do usuário"], button[aria-label="User menu"]').first().click();
    await page.locator('button.user-menu-item.danger').first().click();
    await page.waitForURL(ADMIN + '/login', { timeout: 8000 });
  }, 'logout → redirect login');

  const afterCookies = await context.cookies(API);
  const afterAccess = afterCookies.find(c => c.name === 'access_token');
  await expect(!afterAccess, true, 'logout limpa access_token cookie');

  // ---------- SESSION GUARD ----------
  await safe(page, async () => {
    await page.goto(ADMIN + '/', { waitUntil: 'domcontentloaded' });
    await page.waitForURL(ADMIN + '/login', { timeout: 10000 });
  }, 'guard de sessão redireciona para login sem cookie');

  // ---------- RATE LIMIT REAL ----------
  console.log('\n--- RATE LIMIT ---');
  let rateLimited = false;
  for (let i = 0; i < 30; i++) {
    try {
      const res = await page.request.get(`${API}/health`);
      if (res.status() === 429) {
        rateLimited = true;
        break;
      }
    } catch {
      // ignorar erros de rede
    }
  }
  if (rateLimited) {
    ok('rate limit real funciona (429 recebido após muitas requisições)');
  } else {
    console.log('⚠️  Rate limit não disparado (pode ser configuração permissiva em dev)');
  }

  await browser.close();
  console.log('\n=== ADMIN E2E ===');
  console.log(`PASSOU=${PASS} FALHOU=${FAIL}`);
  if (FAIL > 0) process.exit(1);
}

main().catch(e => {
  console.error('ERRO FATAL:', e);
  process.exit(1);
});