#!/usr/bin/env bun
// @oktis-works/worker - Main Entry Point (pg-boss)

import { PgBoss, Job, JobWithMetadata } from 'pg-boss';
import { getConfig } from '../config/index.js';
import { bootstrap } from '../modules/index.js';
import { createConnection } from '../db/index.js';
import {
  contentPublishHandler,
  contentUnpublishHandler,
  mediaProcessHandler,
  buildCreateHandler,
  deploymentCreateHandler,
  webhookSendHandler,
  cleanupExpiredSessionsHandler,
  cleanupExpiredAuditLogsHandler,
  cacheInvalidateHandler,
  pluginJobHandler,
} from './jobs/handlers.js';
import { mailDeliverHandler } from './jobs/mail-deliver.js';

export interface PgBossWorker {
  boss: PgBoss;
  stop: () => Promise<void>;
}

/**
 * Starts the pg-boss worker in-process.
 * Returns the boss instance and a stop function.
 */
export async function startPgBossWorker(): Promise<PgBossWorker> {
  const lifecycle = await bootstrap();
  const config = getConfig();

  // Establish default tenant context for platform-level initialization
  const { resolveTenantId } = await import('../db/index.js');
  const { establishTenantContext } = await import('../modules/index.js');
  try {
    const defaultTenantId = await resolveTenantId('default');
    await establishTenantContext(defaultTenantId);
  } catch (error) {
    console.warn('[worker] Failed to establish default tenant context during boot:', error instanceof Error ? error.message : String(error));
  }

  // Garante que a conexão com o banco está ativa neste processo
  createConnection(config.database);

  // pg-boss usa a mesma conexão PostgreSQL da aplicação
  const boss = new PgBoss({
    host: config.database.host,
    port: config.database.port,
    database: config.database.database,
    user: config.database.user,
    password: config.database.password,
    ssl: config.database.ssl,
    schema: 'pgboss',
  });

  await boss.start();

  // Handler wrapper para pg-boss (usa includeMetadata para obter createdOn)
  const wrapHandler = (handler: any) => async (jobs: JobWithMetadata[]) => {
    for (const job of jobs) {
      const jobData = job.data as any;
      // JobWithMetadata has createdOn but TypeScript doesn't see it due to case sensitivity
      const createdOn = (job as unknown as Record<string, unknown>)['createdOn'] as Date;
      await handler({
        id: job.id,
        type: job.name,
        payload: jobData.payload,
        tenantId: jobData.tenantId,
        userId: jobData.userId,
        createdAt: createdOn,
      });
    }
  };

  // Registra handlers com concorrência
  const concurrency = config.worker.concurrency;
  const workOptions = { 
    localConcurrency: concurrency, 
    includeMetadata: true,
    batchSize: 100,
  } as const;
  
  // pg-boss requires every queue to exist before a worker (or a schedule)
  // references it — `work()` on a missing queue rejects with
  // PGBOSS_QUEUE_NOT_FOUND and takes the process down. Creating them is
  // idempotent, so every boot can declare the full set.
  const QUEUE_NAMES = [
    'content',
    'media',
    'builds',
    'deployments',
    'webhooks',
    'system',
    'plugins',
    'mails',
    'cleanup.expired_sessions',
    'cleanup.expired_audit_logs',
  ] as const;
  for (const queue of QUEUE_NAMES) {
    await boss.createQueue(queue);
  }

  boss.work('content', workOptions, wrapHandler(contentPublishHandler));
  boss.work('content', workOptions, wrapHandler(contentUnpublishHandler));
  boss.work('media', workOptions, wrapHandler(mediaProcessHandler));
  boss.work('builds', workOptions, wrapHandler(buildCreateHandler));
  boss.work('deployments', workOptions, wrapHandler(deploymentCreateHandler));
  boss.work('webhooks', workOptions, wrapHandler(webhookSendHandler));
  boss.work('cleanup.expired_sessions', workOptions, wrapHandler(cleanupExpiredSessionsHandler));
  boss.work('cleanup.expired_audit_logs', workOptions, wrapHandler(cleanupExpiredAuditLogsHandler));
  boss.work('system', workOptions, wrapHandler(cacheInvalidateHandler));
  boss.work('plugins', workOptions, wrapHandler(pluginJobHandler));
  boss.work('mails', workOptions, wrapHandler(mailDeliverHandler));

  console.log('Worker started with pg-boss queues:', [...QUEUE_NAMES]);

  // Agenda jobs recorrentes (cron: every hour at minute 0)
  await scheduleRecurringJobs(boss);

  const stop = async () => {
    await boss.stop();
    await lifecycle.stop();
  };

  return { boss, stop };
}

async function scheduleRecurringJobs(boss: PgBoss) {
  // Run at minute 0 of every hour: "0 * * * *"
  // pg-boss v10+ takes the QUEUE name as the first argument: a schedule for a
  // queue that was never created fails with a foreign-key violation.
  await boss.schedule('cleanup.expired_sessions', '0 * * * *', {}, {});
  await boss.schedule('cleanup.expired_audit_logs', '0 * * * *', {}, {});
  console.log('Recurring jobs scheduled');
}

// CLI entry point for dedicated worker process
async function main() {
  const { stop } = await startPgBossWorker();
  
  process.on('SIGTERM', async () => {
    console.log('SIGTERM received, shutting down...');
    await stop();
    process.exit(0);
  });

  process.on('SIGINT', async () => {
    console.log('SIGINT received, shutting down...');
    await stop();
    process.exit(0);
  });
}

if ((import.meta as ImportMeta & { main?: boolean }).main) {
  main().catch((error) => {
    console.error('Failed to start worker:', error);
    process.exit(1);
  });
}