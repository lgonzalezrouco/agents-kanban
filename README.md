# Agent Dashboard

[![CI](https://github.com/lgonzalezrouco/agents-kanban/actions/workflows/ci.yml/badge.svg)](https://github.com/lgonzalezrouco/agents-kanban/actions/workflows/ci.yml)

Cloud-hosted dashboard for running Cursor SDK agents through a Plan → Human Gate → Implement → Review pipeline.

**Product brief:** [agent-dashboard-v2-brief.html](agent-dashboard-v2-brief.html) (v2 workflow editor scope, PR slices, v3 preview).

## Packages

| Package     | Stack                                 | Deploy  |
| ----------- | ------------------------------------- | ------- |
| `backend/`  | Express + TypeScript (compiled) + zod | Railway |
| `frontend/` | Vite + React + shadcn                 | Vercel  |

## Prerequisites

- Node.js 24 (`nvm use`)
- pnpm 11
- Docker (local Postgres for auth)

## Local development

```bash
pnpm install
# Installs git hooks (Prettier on staged files via husky + lint-staged)

cp .env.example .env
# Defaults target Docker Postgres; add real GITHUB_* for OAuth sign-in

cp frontend/.env.example frontend/.env.local
# VITE_API_URL=http://localhost:5173 — Vite origin; proxies /api, /jobs, /repositories to :3000

pnpm db:up
pnpm db:migrate
```

`db:migrate` runs Better Auth schema against `DATABASE_URL_MIGRATE` (see `backend/scripts/run-auth-migrate.ts`). Use the same URL as `DATABASE_URL` locally. In production on Railway: **transaction pooler** (6543) for `DATABASE_URL`, **session pooler** (5432, `*.pooler.supabase.com`) for `DATABASE_URL_MIGRATE` — not `db.*.supabase.co` (IPv6-only; Railway cannot reach it).

Run both packages:

```bash
pnpm dev
```

- Backend: <http://localhost:3000/health> (no auth)
- Backend: <http://localhost:3000/api/auth/ok> (Better Auth health)
- Frontend: <http://localhost:5173> — login wall; GitHub OAuth requires real `GITHUB_*` + database locally

## Commands

| Command             | Description                                       |
| ------------------- | ------------------------------------------------- |
| `pnpm db:up`        | Start local Postgres (`docker compose`)           |
| `pnpm db:down`      | Stop local Postgres                               |
| `pnpm db:migrate`   | Apply Better Auth tables (`DATABASE_URL_MIGRATE`) |
| `pnpm typecheck`    | TypeScript strict check (both pkgs)               |
| `pnpm lint`         | ESLint + layer boundaries                         |
| `pnpm test`         | Vitest (both packages)                            |
| `pnpm format`       | Prettier (write)                                  |
| `pnpm format:check` | Prettier (CI check)                               |
| `pnpm build`        | Compile backend + production frontend build       |

Git hooks run `prettier --write` on staged files before each commit (same rules as CI).

## Environment variables

See [.env.example](.env.example). Auth design: [docs/superpowers/specs/2026-05-28-dashboard-auth-design.md](docs/superpowers/specs/2026-05-28-dashboard-auth-design.md).

| Variable                         | Package  | Notes                                                       |
| -------------------------------- | -------- | ----------------------------------------------------------- |
| `BETTER_AUTH_SECRET`             | backend  | Min 32 chars; session encryption                            |
| `BETTER_AUTH_URL`                | backend  | Public Railway URL (no trailing slash)                      |
| `DATABASE_URL`                   | backend  | Supabase **transaction** pooler (port 6543)                 |
| `DATABASE_URL_MIGRATE`           | backend  | Supabase **session** pooler (`:5432`) for `db:migrate` only |
| `GITHUB_CLIENT_ID` / `SECRET`    | backend  | GitHub OAuth App                                            |
| `AUTH_ALLOWED_GITHUB_LOGINS`     | backend  | Comma-separated allowlist                                   |
| `CORS_ORIGIN`                    | backend  | Exact Vercel origin in production                           |
| `CURSOR_API_KEY`, `GITHUB_TOKEN` | backend  | Cursor SDK + GitHub API                                     |
| `VITE_API_URL`                   | frontend | Production: Railway URL; local dev: `http://localhost:5173` |

Do **not** put Supabase anon/service keys or dashboard secrets in the frontend bundle.

## Deploy checklist

### Railway (backend)

1. Service root: `backend/` (config: `backend/railway.toml`)
2. Set auth env vars + `CORS_ORIGIN` (exact Vercel origin, no trailing slash)
3. `DATABASE_URL` = Supabase transaction pooler (`*.pooler.supabase.com:6543`); `DATABASE_URL_MIGRATE` = session pooler (`*.pooler.supabase.com:5432`) — **not** `db.*.supabase.co` (IPv6-only; deploy migrate fails with `ENETUNREACH` on Railway)
4. Docker build compiles backend to `backend/dist/`; start runs `node dist/src/main.js`
5. Each deploy runs `pnpm --filter backend db:migrate:run` (`preDeployCommand` in `railway.toml`)
6. Health check: `/health`; env from Railway service variables (not `../.env` in the image)

**Railway URL:** <!-- RAILWAY_URL -->

### Vercel (frontend)

1. Root directory: `frontend/`
2. Set `VITE_API_URL` to Railway URL (no `VITE_DASHBOARD_SECRET`)

**Vercel URL:** <!-- VERCEL_URL -->

## Architecture

Four layers per package: `model/` → `application/` → `infrastructure/` + `ui/`. Enforced by `eslint-plugin-boundaries`. Wiring only in `backend/src/main.ts` and `frontend/src/config/container.ts`.
