import { getMigrations } from 'better-auth/db/migration';
import { loadAuthMigrateEnv } from '@/config/loadAuthMigrateEnv.js';
import { createAuth } from '@/infrastructure/auth/createAuth.js';

const auth = createAuth(loadAuthMigrateEnv());

const { runMigrations } = await getMigrations(auth.options);
await runMigrations();

console.log('[db:migrate] Applied Better Auth schema');
