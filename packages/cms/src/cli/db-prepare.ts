// @oktis-works/cms - Database preparation shared by CLI database workflows
//
// This module intentionally keeps connection/schema preparation separate from
// seeding. Read-only commands must not recreate demo data or rewrite tenant
// records as an incidental side effect. Structural defaults that every usable
// install needs (default theme activation, core field groups) are synced on
// every path that resolves a tenant — they are global, idempotent and never
// overwrite user edits.

import { join } from 'node:path';

import { initDb } from './db-init.js';

export function getMigrationsDir(options: Record<string, string>): string {
  return options['dir'] ?? join(process.cwd(), 'migrations');
}

export function getTenantId(options: Record<string, string>): string {
  return options['tenant'] ?? 'default';
}

export interface PrepareDbOptions {
  ensureSchema?: boolean;
  seed?: boolean;
  createDefaultTenant?: boolean;
  resolveTenant?: boolean;
  adoptLegacy?: boolean;
  syncTheme?: boolean;
}

/** Prepare the database connection and, when requested, the core schema/seed data. */
export async function prepareDb(
  options: Record<string, string>,
  prepareOptions: PrepareDbOptions = {}
): Promise<string> {
  await initDb();
  const { ensureCoreSchema, resolveTenantId, seedCoreData, seedDemoContent, seedActivateDefaultTheme, seedDefaultFieldGroups, runWithTenantTransaction } = await import('../server/db/index.js');
  if (prepareOptions.ensureSchema !== false) {
    const applied = await ensureCoreSchema({ adoptLegacy: prepareOptions.adoptLegacy });
    if (applied) {
      console.log('✓ core schema applied (database initialized)');
    }
  }

  const tenantId = prepareOptions.resolveTenant === false
    ? ''
    : await resolveTenantId(getTenantId(options), {
      createDefault: prepareOptions.createDefaultTenant !== false,
    });

  if (tenantId && prepareOptions.syncTheme !== false) {
    const { themeService, runWithTenantContext } = await import('../server/modules/index.js');
    await runWithTenantTransaction(tenantId, () => runWithTenantContext({ tenantId }, async () => {
      if (prepareOptions.seed) {
        const seeded = await seedCoreData();
        if (seeded.roles > 0 || seeded.settings > 0) {
          console.log(`✓ seed: ${seeded.roles} roles, ${seeded.settings} settings created`);
        }
        // Demo content (pages, posts, menus) is NOT seeded automatically.
        // Run `okcms seed` explicitly to create demo content.
      }
      // Structural default, not demo data: without the core field groups the
      // admin content editor resolves zero fields and a fresh install cannot
      // create content at all. It runs on every prepare path (db:migrate,
      // dev, seed) exactly like the default theme activation below, and is
      // idempotent (unique key on field_groups/field_definitions + DO NOTHING).
      const fieldGroups = await seedDefaultFieldGroups();
      if (fieldGroups.fieldGroups > 0 || fieldGroups.fieldDefinitions > 0) {
        console.log(`✓ field groups: ${fieldGroups.fieldGroups} groups, ${fieldGroups.fieldDefinitions} definitions created`);
      }
      await themeService.syncFromDirectory(tenantId);
      await seedActivateDefaultTheme(tenantId);
      console.log('✓ default theme activated');
    }));
  }
  if (prepareOptions.resolveTenant === false) return '';
  return tenantId;
}
