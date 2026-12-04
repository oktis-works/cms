import { beforeEach, describe, expect, it, vi } from 'vitest';

// postgres.js hands the `begin` callback a `sql` object that has no `.begin`
// method. Reproduce that shape so a nested tenant transaction would throw
// "getConnection().begin is not a function" if the guard is missing.
const mocks = vi.hoisted(() => {
  const unsafe = vi.fn(async () => [] as unknown[]);
  const transaction = { unsafe } as Record<string, unknown>;
  const begin = vi.fn(async (fn: (tx: unknown) => Promise<unknown>) => fn(transaction));
  const sql = Object.assign(vi.fn(async () => [] as unknown[]), {
    unsafe: vi.fn(async () => [] as unknown[]),
    begin,
  });
  return { unsafe, transaction, begin, sql };
});

vi.mock('postgres', () => ({ default: () => mocks.sql }));

import { createConnection, getConnection, runWithTenantTransaction } from './connection.js';

const config = {
  driver: 'postgres',
  host: 'localhost',
  port: 5432,
  database: 'okcms',
  user: 'postgres',
  password: 'postgres',
} as never;

beforeEach(() => {
  createConnection(config);
  mocks.begin.mockClear();
  mocks.unsafe.mockClear();
});

describe('runWithTenantTransaction', () => {
  it('reuses the active transaction instead of calling begin on the transaction object', async () => {
    const result = await runWithTenantTransaction('tenant-a', async () => {
      expect(getConnection()).toBe(mocks.transaction);
      return runWithTenantTransaction('tenant-a', async () => 'ok', 'user-1');
    });

    expect(result).toBe('ok');
    expect(mocks.begin).toHaveBeenCalledTimes(1);
    expect(mocks.unsafe).toHaveBeenCalledWith(
      "SELECT set_config('app.current_tenant_id', $1, true)",
      ['tenant-a']
    );
    expect(mocks.unsafe).toHaveBeenCalledWith(
      "SELECT set_config('app.current_user_id', $1, true)",
      ['user-1']
    );
  });

  it('refuses to switch tenant inside an active tenant transaction', async () => {
    await expect(
      runWithTenantTransaction('tenant-a', () =>
        runWithTenantTransaction('tenant-b', async () => 'leak')
      )
    ).rejects.toThrow(/tenant "tenant-a"/);

    expect(mocks.begin).toHaveBeenCalledTimes(1);
  });
});
