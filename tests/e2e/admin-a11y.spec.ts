import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const KEY_ROUTES = [
  '/',
  '/login',
  '/content/post',
  '/content/post/new',
  '/media',
  '/users',
  '/settings',
  '/settings/custom-fields',
  '/themes',
  '/customize',
];

test.describe('Admin Accessibility (axe)', () => {
  for (const route of KEY_ROUTES) {
    test(`Route ${route} has no critical/serious violations`, async ({ page }) => {
      await page.goto(route, { waitUntil: 'domcontentloaded', timeout: 30000 });
      
      const accessibilityScanResults = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      
      const criticalSerious = accessibilityScanResults.violations.filter(
        v => v.impact === 'critical' || v.impact === 'serious'
      );
      
      if (criticalSerious.length > 0) {
        console.log(`${route} violations:`, criticalSerious.map(v => `${v.id} (${v.impact}): ${v.description}`));
      }
      
      expect(criticalSerious.length).toBe(0);
    });
  }
});