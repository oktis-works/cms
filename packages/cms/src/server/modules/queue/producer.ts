// @oktis-works/core - Queue Producer (produção de jobs pg-boss)
//
// Único ponto de produção de jobs da aplicação. A fila é OPCIONAL:
// PostgreSQL indisponível → degradação silenciosa (log espaçado, nenhum throw) —
// a API continua funcionando sem background jobs (TASK A3).
//
// Substitui BullMQ + ioredis por pg-boss (PostgreSQL-based job queue).

import { PgBoss, SendOptions, ScheduleOptions } from 'pg-boss';
import { getConfig } from '../../config/index.js';

/** Job types produzidos pelo núcleo (consumidos pelo worker). */
export type JobType =
  | 'content.publish'
  | 'content.unpublish'
  | 'media.process'
  | 'build.create'
  | 'deployment.create'
  | 'webhook.send'
  | 'cache.invalidate'
  | 'cleanup.expired_sessions'
  | 'cleanup.expired_audit_logs'
  | 'plugin.job'
  | 'mail.deliver';

/** jobType → fila pg-boss (o worker registra um worker por fila). */
const QUEUE_BY_JOB_TYPE: Record<JobType, string> = {
  'content.publish': 'content',
  'content.unpublish': 'content',
  'media.process': 'media',
  'build.create': 'builds',
  'deployment.create': 'deployments',
  'webhook.send': 'webhooks',
  'cache.invalidate': 'system',
  'cleanup.expired_sessions': 'cleanup.expired_sessions',
  'cleanup.expired_audit_logs': 'cleanup.expired_audit_logs',
  'plugin.job': 'plugins',
  'mail.deliver': 'mails',
};

export interface EnqueueOptions {
  tenantId?: string;
  userId?: string;
  jobId?: string;
  delay?: number;
  priority?: number;
}

/** Contrato dos dados gravados no job (o worker mapeia para JobData). */
export interface JobEnvelope {
  payload: Record<string, unknown>;
  tenantId: string;
  userId?: string;
}

const WARN_INTERVAL_MS = 30_000;

export class QueueProducer {
  private boss: PgBoss | null = null;
  private pgDisabled = false;
  private lastWarnAt = 0;

  /**
   * Conexão lazy: só abre quando o primeiro job é enfileirado.
   * Degradação silenciosa se o PostgreSQL estiver fora.
   */
  private async ensureBoss(): Promise<PgBoss | null> {
    if (this.pgDisabled) return null;
    if (this.boss) return this.boss;

    try {
      const config = getConfig();
      const db = config.database;

      // pg-boss usa a mesma conexão do Postgres da aplicação
      this.boss = new PgBoss({
        host: db.host,
        port: db.port,
        database: db.database,
        user: db.user,
        password: db.password,
        ssl: db.ssl,
        // Schema onde pg-boss cria as tabelas (padrão: pgboss)
        schema: 'pgboss',
      });

      await this.boss.start();
      return this.boss;
    } catch {
      this.pgDisabled = true;
      return null;
    }
  }

  /**
   * Enfileira um job. Retorna true quando enfileirado; false quando a fila
   * está desativada/indisponível — NUNCA lança (fila é opcional).
   */
  async enqueue(
    jobType: JobType | string,
    payload: Record<string, unknown>,
    options: EnqueueOptions = {}
  ): Promise<boolean> {
    const queueName = QUEUE_BY_JOB_TYPE[jobType as JobType];
    if (!queueName) {
      return false;
    }

    const boss = await this.ensureBoss();
    if (!boss) return false;

    try {
      const envelope: JobEnvelope = {
        payload,
        tenantId: options.tenantId ?? 'default',
        userId: options.userId,
      };

      const sendOptions: SendOptions = {
        retryLimit: 3,
        retryDelay: 1_000,
        retryBackoff: true, // exponential backoff
        startAfter: options.delay ? options.delay : undefined,
        singletonKey: options.jobId, // idempotency via singletonKey
      };

      await boss.send(queueName, envelope, sendOptions);
      return true;
    } catch (error) {
      this.warnDegraded(jobType, error);
      return false;
    }
  }

  /**
   * Agenda/recalcula um job recorrente (fila `plugins` / plugin.job).
   * Idempotente: remove agendas pré-existentes do mesmo `jobId` antes de
   * re-adicionar (spec pode ter mudado de `every` para `cron`). Nunca lança.
   */
  async scheduleRepeatable(
    jobType: JobType | string,
    jobId: string,
    payload: Record<string, unknown>,
    spec: { every?: number; cron?: string },
    options: EnqueueOptions = {}
  ): Promise<boolean> {
    const queueName = QUEUE_BY_JOB_TYPE[jobType as JobType];
    if (!queueName) return false;

    const boss = await this.ensureBoss();
    if (!boss) return false;

    try {
      // pg-boss schedule: (name, cron, data, options)
      // cron string is required; convert `every` ms to cron if needed
      let cron: string;
      if (typeof spec.cron === 'string' && spec.cron.trim().length > 0) {
        cron = spec.cron;
      } else if (typeof spec.every === 'number' && spec.every > 0) {
        // Convert milliseconds to cron (approximate: every N minutes)
        const minutes = Math.max(1, Math.round(spec.every / 60000));
        cron = `*/${minutes} * * * *`;
      } else {
        return false;
      }

      const envelope: JobEnvelope = {
        payload,
        tenantId: options.tenantId ?? 'default',
        userId: options.userId,
      };

      // pg-boss: cancelar agenda anterior com mesmo nome (idempotência)
      await boss.cancel(jobId, jobId).catch(() => undefined);

      const scheduleOptions: ScheduleOptions = {
        key: jobId,
        tz: 'UTC',
      };

      await boss.schedule(jobId, cron, envelope, scheduleOptions);
      return true;
    } catch (error) {
      this.warnDegraded(`${jobType}(schedule)`, error);
      return false;
    }
  }

  /** Cancela agendas recorrentes do `jobId`. Nunca lança. */
  async cancelRepeatable(jobType: JobType | string, jobId: string): Promise<boolean> {
    const queueName = QUEUE_BY_JOB_TYPE[jobType as JobType];
    if (!queueName) return false;

    const boss = await this.ensureBoss();
    if (!boss) return false;

    try {
      await boss.cancel(jobId, jobId).catch(() => undefined);
      return true;
    } catch (error) {
      this.warnDegraded(`${jobType}(cancel)`, error);
      return false;
    }
  }

  /** Log espaçado (1x/30s): degradação visível sem poluir o log. */
  private warnDegraded(jobType: string, error: unknown): void {
    const now = Date.now();
    if (now - this.lastWarnAt < WARN_INTERVAL_MS) return;
    this.lastWarnAt = now;

    const message = error instanceof Error ? error.message : String(error);
    console.warn(
      `[queue-producer] Fila indisponível — job "${jobType}" não enfileirado (API segue degradada sem background): ${message}`
    );
  }

  async close(): Promise<void> {
    if (this.boss) {
      await this.boss.stop().catch(() => undefined);
      this.boss = null;
    }
  }
}

export const queueProducer = new QueueProducer();

/** Atalho funcional para o singleton (usado por publisher, webhooks, rotas). */
export function enqueueJob(
  jobType: JobType | string,
  payload: Record<string, unknown>,
  options: EnqueueOptions = {}
): Promise<boolean> {
  return queueProducer.enqueue(jobType, payload, options);
}