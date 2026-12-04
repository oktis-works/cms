import { existsSync, readFileSync } from 'node:fs';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const fail = (message) => { throw new Error(message); };
const packageJson = JSON.parse(readFileSync(join(root, 'packages/cms/package.json'), 'utf8'));
if (!packageJson.dependencies?.postgres) fail('provider driver dependency missing: postgres');
if (!existsSync(join(root, 'packages/cms/src/server/db/schema/schema.sql'))) fail('provider schema missing: schema.sql');
const ci = readFileSync(join(root, '.github/workflows/ci.yml'), 'utf8');
if (!ci.includes('postgres:16')) fail('CI provider matrix omits postgres:16');

// Count real migration files (exclude tests and helpers that are not migrations).
const migrationsDir = join(root, 'packages/cms/src/server/db/migrations');
const migrationFiles = existsSync(migrationsDir)
  ? readdirSync(migrationsDir).filter(
      (f) =>
        f.endsWith('.ts') &&
        !f.endsWith('.test.ts') &&
        !f.endsWith('.test.js') &&
        // Infrastructure files, not schema migrations:
        f !== 'runner.ts' &&
        f !== 'preflight.ts' &&
        f !== 'seed.ts'
    )
  : [];

if (migrationFiles.length === 0) {
  fail('No migration files found in packages/cms/src/server/db/migrations/');
}

// Each migration file must carry a header (a leading comment block describing it).
const missingHeader = [];
for (const f of migrationFiles) {
  const content = readFileSync(join(migrationsDir, f), 'utf8').trim();
  if (!content.startsWith('//') && !content.startsWith('/*')) {
    missingHeader.push(f);
  }
}
if (missingHeader.length > 0) {
  fail(`Migration file(s) without a header comment: ${missingHeader.join(', ')}`);
}

// Derive the highest referenced version from migration headers (e.g. "V025").
let highestVersion = null;
const versionRegex = /V(\d{3})/g;
for (const f of migrationFiles) {
  const content = readFileSync(join(migrationsDir, f), 'utf8');
  let m;
  while ((m = versionRegex.exec(content)) !== null) {
    const v = Number.parseInt(m[1], 10);
    if (highestVersion === null || v > highestVersion) highestVersion = v;
  }
}

console.log(
  JSON.stringify({
    ok: true,
    providers: ['postgres'],
    migrationCount: migrationFiles.length,
    highestVersion: highestVersion !== null ? `V${String(highestVersion).padStart(3, '0')}` : null,
    migrations: migrationFiles,
  })
);
