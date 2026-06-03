import pg from 'pg';
import type { AuthEnv } from '@/infrastructure/auth/AuthEnv.js';
import { resolveAuthPoolSsl } from '@/infrastructure/auth/resolveAuthPoolSsl.js';

let pool: pg.Pool | undefined;

type AuthPoolConfig = pg.PoolConfig & {
  prepare?: boolean;
};

export function getAuthPool(env: AuthEnv): pg.Pool {
  if (!pool) {
    const poolConfig: AuthPoolConfig = {
      connectionString: env.DATABASE_URL,
      ssl: resolveAuthPoolSsl(env.DATABASE_URL),
      max: 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
      prepare: false,
    };
    pool = new pg.Pool(poolConfig);
  }
  return pool;
}

export async function closeAuthPool(): Promise<void> {
  await pool?.end();
  pool = undefined;
}
