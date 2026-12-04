import { test, expect } from '@playwright/test';

const ADMIN_ROUTES = [
  '/',
  '/login',
  '/404',
  '/content/post',
  '/content/post/new',
  '/content/post/edit/test-id',
  '/content/post/taxonomy',
  '/media',
  '/media/upload',
  '/menus',
  '/users',
  '/users/new',
  '/users/test-id',
  '/comments',
  '/plugins',
  '/plugins/some-plugin',
  '/themes',
  '/customize',
  '/settings',
  '/settings/general',
  '/settings/reading',
  '/settings/seo',
  '/settings/post-types',
  '/settings/taxonomies',
  '/settings/custom-fields',
  '/settings/custom-fields/test-id',
  '/settings/access',
  '/settings/logs',
  '/settings/webhooks',
  '/settings/api-keys',
];

test.describe('Admin Route Smoke Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Set viewport
    await page.setViewportSize({ width: 1440, height: 900 });
  });

  for (const route of ADMIN_ROUTES) {
    test(`Route ${route} loads without 5xx`, async ({ page }) => {
      const response = await page.goto(route, { waitUntil: 'domcontentloaded', timeout: 30000 });
      
      // Should not be a server error
      expect(response?.status()).toBeLessThan(500);
      
      // Should have content
      const bodyText = await page.locator('body').innerText();
      expect(bodyText.length).toBeGreaterThan(0);
    });
  }

  test.describe('Login Flow', () => {
    test('shows login form on /login', async ({ page }) => {
      await page.goto('/login');
      await expect(page.locator('input[type="email"]')).toBeVisible();
      await expect(page.locator('input[type="password"]')).toBeVisible();
      await expect(page.locator('button[type="submit"]')).toBeVisible();
    });
  });

  test.describe('404 Page', () => {
    test('shows 404 for unknown routes', async ({ page }) => {
      const response = await page.goto('/nonexistent-route-xyz');
      expect(response?.status()).toBe(404);
    });
  });
});