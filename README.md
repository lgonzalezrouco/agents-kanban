# Agent Dashboard

[![CI](https://github.com/lgonzalezrouco/agents-kanban/actions/workflows/ci.yml/badge.svg)](https://github.com/lgonzalezrouco/agents-kanban/actions/workflows/ci.yml)

Cloud-hosted dashboard for running Cursor SDK agents through a Plan → Human Gate → Implement → Review pipeline.

**Last updated:** 2026-05-28

## Packages

| Package     | Stack                 | Deploy  |
| ----------- | --------------------- | ------- |
| `backend/`  | Express + tsx + zod   | Railway |
| `frontend/` | Vite + React + shadcn | Vercel  |

## Prerequisites

- Node.js 24 (`nvm use`)
- pnpm 11

## Local development

```bash
pnpm install
# Installs git hooks (Prettier on staged files via husky + lint-staged)

# Backend
export DASHBOARD_SECRET=dev-secret
pnpm --filter backend dev

# Frontend (separate terminal)
cp frontend/.env.example frontend/.env.local
# Edit VITE_DASHBOARD_SECRET to match DASHBOARD_SECRET
pnpm --filter frontend dev
```

Or run both:

```bash
pnpm dev
```

- Backend: <http://localhost:3000/health> (no auth)
- Backend: <http://localhost:3000/api/status> (header `X-Api-Key: $DASHBOARD_SECRET`)
- Frontend: <http://localhost:5173> — Vite proxies `/api` to the backend

## Commands

| Command             | Description                         |
| ------------------- | ----------------------------------- |
| `pnpm typecheck`    | TypeScript strict check (both pkgs) |
| `pnpm lint`         | ESLint + layer boundaries           |
| `pnpm test`         | Vitest (both packages)              |
| `pnpm format`       | Prettier (write)                    |
| `pnpm format:check` | Prettier (CI check)                 |
| `pnpm build`        | Production frontend build           |

Git hooks run `prettier --write` on staged files before each commit (same rules as CI).

## Environment variables

See [.env.example](.env.example). PR1 validates:

| Variable                | Package  | Notes                                       |
| ----------------------- | -------- | ------------------------------------------- |
| `DASHBOARD_SECRET`      | backend  | Required; matched by `X-Api-Key`            |
| `CORS_ORIGIN`           | backend  | Required in production (Vercel URL)         |
| `PORT`                  | backend  | Default 3000; Railway sets automatically    |
| `VITE_API_URL`          | frontend | Railway URL in production; empty uses proxy |
| `VITE_DASHBOARD_SECRET` | frontend | Same value as `DASHBOARD_SECRET`            |

## Deploy checklist

### Railway (backend)

1. Service root: `backend/`
2. Set `DASHBOARD_SECRET` and `CORS_ORIGIN` (exact Vercel origin, no trailing slash)
3. Health check: `/health`
4. Start: `pnpm start`

**Railway URL:** <!-- RAILWAY_URL -->

### Vercel (frontend)

1. Root directory: `frontend/`
2. Set `VITE_API_URL` to Railway URL
3. Set `VITE_DASHBOARD_SECRET` to same secret as backend

**Vercel URL:** <!-- VERCEL_URL -->

## Architecture

Four layers per package: `model/` → `application/` → `infrastructure/` + `ui/`. Enforced by `eslint-plugin-boundaries`. Wiring only in `backend/src/main.ts` and `frontend/src/config/container.ts`.

Spec: [docs/superpowers/specs/2026-05-25-pr1-bootstrap-design.md](docs/superpowers/specs/2026-05-25-pr1-bootstrap-design.md)
