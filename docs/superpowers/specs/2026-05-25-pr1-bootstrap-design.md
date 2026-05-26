# PR 1 — Repo Bootstrap + First Deploy

**Date:** 2026-05-25  
**Status:** Approved  
**Brief reference:** `agent-dashboard-brief.html` section 09, PR 1

## Goal

Solve the deploy pipeline before features land. Deliver two pnpm workspace packages (`backend/`, `frontend/`), full tooling (TypeScript strict, ESLint layer boundaries, Prettier, Vitest), hello-world endpoints wired end-to-end with auth, Tailwind + shadcn UI foundation, CI green on `main`, and live URLs on Railway + Vercel.

## Decisions

| Topic                | Choice                                                                                  |
| -------------------- | --------------------------------------------------------------------------------------- |
| Architecture         | Express backend (Railway) + Vite/React frontend (Vercel) — original brief               |
| Monorepo             | pnpm workspaces                                                                         |
| Node.js              | 24 LTS ("Krypton"), hard-pinned via `.nvmrc` and `engines`                              |
| Deploy scope         | Live Railway + Vercel URLs in PR 1; accounts ready                                      |
| Hello-world wiring   | Frontend fetches backend via `VITE_API_URL`                                             |
| Endpoints            | Public `GET /health` + authenticated `GET /api/status`                                  |
| Tests                | Backend supertest (401/200 auth paths) + frontend render smoke                          |
| Formatting           | Prettier from day one, enforced in CI                                                   |
| Styling              | Tailwind via `shadcn init` CLI; `card`, `alert`, `spinner` components via `shadcn add`  |
| Implementation style | Plumbing-first (Approach 1): scaffold layers + tooling; minimal code in `ui/http/` only |
| File creation        | Prefer CLI commands over hand-written scaffolding                                       |

## Monorepo layout

```
agents-kanban/
├── pnpm-workspace.yaml          # packages: backend, frontend
├── package.json                 # root scripts via pnpm -r
├── .nvmrc                       # 24
├── .prettierrc + .prettierignore
├── .env.example                 # all vars documented, no secrets
├── .github/workflows/ci.yml
├── README.md
├── backend/
│   ├── src/
│   │   ├── model/               # empty (.gitkeep)
│   │   ├── application/         # empty
│   │   ├── infrastructure/      # empty
│   │   ├── ui/http/             # server, routes, middleware, controllers
│   │   ├── shared/              # empty (Result.ts in PR 3)
│   │   ├── config/env.ts        # zod — DASHBOARD_SECRET, PORT, CORS_ORIGIN
│   │   └── main.ts
│   ├── tests/
│   ├── tsconfig.json
│   ├── .eslintrc.cjs            # eslint-plugin-boundaries
│   ├── railway.toml
│   └── package.json
└── frontend/
    ├── src/
    │   ├── model/ … config/     # empty layer dirs
    │   ├── application/GetStatusService.ts
    │   ├── ui/pages/HomePage.tsx
    │   ├── infrastructure/api/StatusApiClient.ts
    │   ├── config/container.ts    # wires StatusApiClient → GetStatusService
    │   ├── components/ui/       # shadcn components (card, alert, spinner)
    │   ├── App.tsx + main.tsx
    │   └── vite-env.d.ts
    ├── tests/
    ├── tsconfig.json
    ├── .eslintrc.cjs
    ├── components.json          # shadcn
    └── package.json
```

Shared ESLint/Prettier config at root; each package extends via `.eslintrc.cjs`.

## CLI-first bootstrap sequence

Run in order during implementation. Hand-write files only where no CLI exists.

| Step | Command                                                                                    | Creates                                        |
| ---- | ------------------------------------------------------------------------------------------ | ---------------------------------------------- |
| 1    | `pnpm init` (root)                                                                         | Root `package.json`                            |
| 2    | Create `pnpm-workspace.yaml`                                                               | 2-line workspace file (no CLI)                 |
| 3    | `pnpm create vite frontend --template react-ts`                                            | Frontend scaffold                              |
| 4    | `cd frontend && pnpm dlx shadcn@latest init --defaults`                                    | Tailwind v4, Vite plugin, CSS vars, `@/` alias |
| 5    | `pnpm dlx shadcn@latest add card alert spinner`                                            | Hello-world UI components                      |
| 6    | `mkdir -p backend && cd backend && pnpm init`                                              | Backend package                                |
| 7    | `pnpm add express cors zod` + dev deps                                                     | Backend runtime + tooling                      |
| 8    | `pnpm add -D prettier typescript-eslint …` (root)                                          | Shared dev tooling                             |
| 9    | `mkdir -p backend/src/{model,application,infrastructure,ui/http/middleware,shared,config}` | Layer folders                                  |
| 10   | `mkdir -p frontend/src/{model,application,infrastructure/api,ui/pages,config}`             | Frontend layers                                |
| 11   | `railway link` + configure service root `backend/`                                         | Railway project                                |
| 12   | `vercel link` with root directory `frontend/`                                              | Vercel project                                 |

Use `pnpm pkg set scripts.*` at root and in packages to add npm scripts without hand-editing JSON when possible.

### Hand-written only (no CLI equivalent)

- `eslint-plugin-boundaries` layer rules (brief-specific)
- Backend Express app: routes, middleware, controllers
- `config/env.ts` zod schemas
- Vitest/supertest test files
- GitHub Actions workflow YAML
- README

## Backend

### Stack

- Express, `tsx` for dev and production start
- `cors` with origin from `CORS_ORIGIN` env var (Vercel URL in production)
- `zod` env validation in `config/env.ts` — only file that reads `process.env`

### Endpoints

| Route             | Auth                          | Response                                                   |
| ----------------- | ----------------------------- | ---------------------------------------------------------- |
| `GET /health`     | None                          | `{ "status": "ok" }` — Railway health probe                |
| `GET /api/status` | `X-Api-Key: DASHBOARD_SECRET` | `{ "status": "ok", "service": "agent-dashboard-backend" }` |

### Layers in PR 1

Code lives only in:

- `config/env.ts` — validates `PORT` (default 3000), `DASHBOARD_SECRET` (required), `CORS_ORIGIN` (defaults to `http://localhost:5173` in dev; required in production)
- `ui/http/` — `server.ts`, `sharedSecretAuth.ts` middleware, route registration
- `main.ts` — wires env → server

All other layer directories exist empty with `.gitkeep`. Full layer rules enforced by ESLint from day one.

### Env vars (PR 1 validated)

| Variable           | Required PR 1                                   | Notes                             |
| ------------------ | ----------------------------------------------- | --------------------------------- |
| `PORT`             | No (default 3000)                               | Railway sets automatically        |
| `DASHBOARD_SECRET` | Yes                                             | Shared secret for `X-Api-Key`     |
| `CORS_ORIGIN`      | No in dev (defaults to `http://localhost:5173`) | Vercel frontend URL in production |

Other vars (`CURSOR_API_KEY`, `ANTHROPIC_API_KEY`, `GITHUB_TOKEN`) documented in `.env.example` but not validated until later PRs.

## Frontend

### Stack

- Vite + React + TypeScript (from `create vite`)
- Tailwind v4 + shadcn/ui (from `shadcn init --defaults`)
- Components: `Card`, `Alert`, `Spinner` (from `shadcn add`)

### Hello-world page

Layer wiring (minimal but boundary-compliant):

- `application/GetStatusService.ts` — accepts a `StatusFetcher` function via constructor (no infrastructure import)
- `infrastructure/api/StatusApiClient.ts` — fetch wrapper; calls `GET ${VITE_API_URL}/api/status` with `X-Api-Key`
- `config/container.ts` — composition root; imports all layers, wires `StatusApiClient` into `GetStatusService`
- `ui/pages/HomePage.tsx` — calls `GetStatusService` from container; never imports infrastructure directly

`config/` and `main.ts` are composition roots exempt from layer boundary rules (they wire layers together).

`HomePage` behavior:

1. On mount, calls `GetStatusService.getStatus()`
2. Shows loading (`Spinner`), success (`Card` with backend response), or error (`Alert`)
3. Styled with Tailwind semantic tokens (`bg-background`, `text-foreground`, etc.)

### Dev proxy

Vite `server.proxy` maps `/api` → `http://localhost:3000` so local dev avoids CORS. Production uses full `VITE_API_URL`.

### Env vars

| Variable                | Purpose             |
| ----------------------- | ------------------- |
| `VITE_API_URL`          | Railway backend URL |
| `VITE_DASHBOARD_SECRET` | Sent as `X-Api-Key` |

## Tooling

### TypeScript

Both packages:

```json
{
  "strict": true,
  "noUncheckedIndexedAccess": true,
  "exactOptionalPropertyTypes": true
}
```

### ESLint

`eslint-plugin-boundaries` rules (both packages):

- `model/` — imports only from `model/` and `shared/`
- `application/` — imports `model/`, `shared/`; never `infrastructure/` or `ui/`
- `infrastructure/` — imports `model/`, `shared/`; never `ui/`
- `ui/` — imports `application/`, `model/`, `shared/`; never `infrastructure/` directly
- `config/` and `main.ts` — composition roots; may import all layers for wiring only

Cross-layer violations are build errors.

### Prettier

Root `.prettierrc`. Scripts: `format`, `format:check`. CI runs `format:check`.

### Vitest

**Backend tests** (`tests/health.test.ts`, `tests/status.test.ts`):

- `GET /health` → 200, no auth header needed
- `GET /api/status` without key → 401
- `GET /api/status` with valid key → 200, body contains `service`

**Frontend tests** (`tests/HomePage.test.tsx`):

- Renders without crash (smoke)
- Optional: mock fetch, assert success state

## CI/CD

### GitHub Actions (`ci.yml`)

Trigger: push to `main`, pull requests.

```yaml
steps:
  - checkout
  - pnpm/action-setup
  - setup-node (24, cache pnpm)
  - pnpm install --frozen-lockfile
  - pnpm typecheck # pnpm -r exec tsc --noEmit
  - pnpm lint
  - pnpm format:check
  - pnpm test
  - pnpm build # frontend only — verifies Tailwind + shadcn build
```

### Railway (backend)

- Service root: `backend/`
- Build: `pnpm install` (no compile step — `tsx` runs TypeScript directly)
- Start: `pnpm start` → `tsx src/main.ts`
- Env: `DASHBOARD_SECRET`, `CORS_ORIGIN`; `PORT` auto-set
- Health check path: `/health`

### Vercel (frontend)

- Root directory: `frontend/`
- Build: `pnpm build`
- Output: `dist`
- Env: `VITE_API_URL`, `VITE_DASHBOARD_SECRET`
- Deploy hook: push to `main`

## Error handling

| Scenario                                     | Behavior                                           |
| -------------------------------------------- | -------------------------------------------------- |
| Missing/invalid `X-Api-Key` on `/api/status` | 401 `{ "error": "Unauthorized" }`                  |
| Backend unreachable from frontend            | `HomePage` shows `Alert` with error message        |
| Invalid env at startup                       | Process exits with zod validation error message    |
| CORS mismatch                                | Browser blocks fetch; fix `CORS_ORIGIN` on Railway |

## Success criteria

PR 1 is complete when:

1. `pnpm typecheck && pnpm lint && pnpm test && pnpm format:check` pass at repo root
2. `pnpm build` succeeds in `frontend/`
3. GitHub Actions CI is green on `main`
4. Railway URL: `GET /health` returns 200
5. Railway URL: `GET /api/status` with valid key returns 200
6. Vercel URL: hello-world page displays backend status in a styled shadcn `Card`
7. Empty layer folders exist in both packages; boundary lint rules active
8. README documents: env vars, local dev (`pnpm dev` both packages), deploy setup, live URLs

## Out of scope (deferred)

- Domain model (`Job`, `Pipeline`, etc.) — PR 3
- Application services — PR 4
- Full HTTP API + SSE — PR 5
- Cursor SDK, GitHub, Anthropic integration — PR 6–7
- Kanban board — PR 8
- Env validation for `CURSOR_API_KEY`, `ANTHROPIC_API_KEY`, `GITHUB_TOKEN`

## Risks and mitigations

| Risk                                        | Mitigation                                                            |
| ------------------------------------------- | --------------------------------------------------------------------- |
| CORS blocks frontend → backend              | Set `CORS_ORIGIN` to exact Vercel URL; test in PR 1 acceptance        |
| shadcn init conflicts with Vite template    | Run init immediately after `create vite`; commit before layering      |
| Railway/Vercel env vars out of sync         | `.env.example` + README checklist; same `DASHBOARD_SECRET` both sides |
| eslint boundaries too strict for empty dirs | Only lint files that exist; rules apply as code lands                 |
