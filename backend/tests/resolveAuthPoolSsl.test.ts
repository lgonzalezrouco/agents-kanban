import { describe, expect, it } from 'vitest';
import { resolveAuthPoolSsl } from '@/infrastructure/auth/resolveAuthPoolSsl.js';

describe('resolveAuthPoolSsl', () => {
  it('disables SSL for local Docker Postgres', () => {
    expect(
      resolveAuthPoolSsl('postgres://postgres:postgres@localhost:5432/agents_kanban'),
    ).toBeUndefined();
    expect(
      resolveAuthPoolSsl('postgres://postgres:postgres@127.0.0.1:5432/agents_kanban'),
    ).toBeUndefined();
  });

  it('encrypts without Node CA verification for Supabase pooler hosts', () => {
    expect(
      resolveAuthPoolSsl(
        'postgres://postgres.x:secret@aws-0-us-east-1.pooler.supabase.com:5432/postgres',
      ),
    ).toEqual({ rejectUnauthorized: false });
  });

  it('verifies certificates for other remote hosts', () => {
    expect(resolveAuthPoolSsl('postgres://user:pass@db.example.com:5432/app')).toEqual({
      rejectUnauthorized: true,
    });
  });
});
