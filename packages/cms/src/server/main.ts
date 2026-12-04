// @oktis-works/cms - Main Entry Point
// Single Hono app serving API, Admin SPA, Web rendering, and Jobs

import { bootstrap, getEventBus, registerEventAuditLog } from './modules/index.js';
import { resolveTenantId } from './db/index.js';
import { establishTenantContext } from './modules/index.js';
import { CMS_VERSION } from '../sdk/validation/index.js';
import { isJwtKeysConfigured } from './config/index.js';
import { createApp } from './app.js';

async function main(runWorker = true) {
  // Bootstrap core services
  const lifecycle = await bootstrap();

  // Validate JWT_KEYS
  const isProduction = process.env['NODE_ENV'] === 'production';
  if (!isJwtKeysConfigured(process.env['JWT_KEYS'] ?? '')) {
    const msg = 'JWT_KEYS is missing or invalid — generate an RS256 key pair with `okcms init` or `okcms dev`';
    if (isProduction) {
      console.error(`[cms] FATAL: ${msg}`);
      process.exit(1);
    } else {
      console.warn(`[cms] WARNING: ${msg} (auth will not work correctly)`);
    }
  }

  // Establish default tenant context
  try {
    const defaultTenantId = await resolveTenantId('default');
    await establishTenantContext(defaultTenantId);
  } catch (error) {
    console.warn('[cms] Failed to establish default tenant context during boot:', error instanceof Error ? error.message : String(error));
  }

  // Register audit log handler
  registerEventAuditLog(getEventBus());

  const app = createApp();

  const port = Number(process.env['PORT'] ?? 3000);

  const { serve } = await import('@hono/node-server');
  serve({ fetch: app.fetch, port }, (info) => {
    console.log(`OkCMS v${CMS_VERSION} running on http://localhost:${info.port}`);
    console.log(`  Admin: http://localhost:${info.port}/admin`);
    console.log(`  API:   http://localhost:${info.port}/api`);
    if (runWorker) {
      console.log(`  Worker: in-process (pg-boss)`);
    }
  });

  // Start pg-boss worker in-process unless disabled
  let workerStop: (() => Promise<void>) | null = null;
  if (runWorker) {
    const { startWorker } = await import('./app.js');
    const worker = await startWorker();
    workerStop = worker.stop;
  }

  process.on('SIGTERM', async () => {
    console.log('SIGTERM received, shutting down...');
    if (workerStop) await workerStop();
    await lifecycle.stop();
    process.exit(0);
  });

  process.on('SIGINT', async () => {
    console.log('SIGINT received, shutting down...');
    if (workerStop) await workerStop();
    await lifecycle.stop();
    process.exit(0);
  });
}

// CLI entry point
if ((import.meta as ImportMeta & { main?: boolean }).main) {
  const args = process.argv.slice(2);
  if (args.includes('--worker')) {
    // Dedicated worker process (no HTTP server)
    const { startWorker } = await import('./app.js');
    await startWorker();
  } else {
    // Main server with optional in-process worker
    const runWorker = !args.includes('--no-worker');
    await main(runWorker);
  }
}

export { createApp } from './app.js';
export { startServer, startWorker } from './app.js';