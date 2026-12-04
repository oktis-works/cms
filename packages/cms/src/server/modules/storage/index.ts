// @oktis-works/core - Storage module barrel
//
// The driver factory lives in factory.ts so migrator.ts can import it without
// cycling through this file (this barrel re-exports the migrator).

import { createStorageDriver } from './factory.js';

export { createStorageDriver, S3_LIKE } from './factory.js';
export type { StorageDriverName } from './factory.js';

export const storage = createStorageDriver();

export { StorageMigrator, createMigrator } from './migrator.js';
export type { MigrationResult } from './migrator.js';

export type { StorageDriver, StorageObject } from './driver.js';
