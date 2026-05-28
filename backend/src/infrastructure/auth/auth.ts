import { loadEnv } from '../../config/env.js';
import { createAuth } from './createAuth.js';

/** Optional entrypoint for `better-auth` CLI (`--config`); prefer `pnpm db:migrate`. */
export const auth = createAuth(loadEnv());
