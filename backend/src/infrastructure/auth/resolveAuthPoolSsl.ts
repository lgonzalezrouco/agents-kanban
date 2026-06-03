import type { ConnectionOptions } from 'node:tls';

function isLocalPostgresHost(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1';
}

function isSupabaseHost(hostname: string): boolean {
  return hostname === 'supabase.com' || hostname.endsWith('.supabase.com');
}

/** SSL for pg.Pool: local Docker needs none; Supabase pooler encrypts without Node CA verification. */
export function resolveAuthPoolSsl(connectionString: string): ConnectionOptions | undefined {
  let hostname: string;
  try {
    hostname = new URL(connectionString).hostname;
  } catch {
    return { rejectUnauthorized: false };
  }

  if (isLocalPostgresHost(hostname)) {
    return undefined;
  }

  if (isSupabaseHost(hostname)) {
    return { rejectUnauthorized: false };
  }

  return { rejectUnauthorized: true };
}
