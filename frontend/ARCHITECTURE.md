# Frontend architecture

The Agent Dashboard frontend is a Vite + React SPA: a four-column Kanban board, live SSE log tails, New Task flow, and Approve/Cancel actions against the backend HTTP API.

## Directory layout

```text
src/
  app/              main.tsx, App.tsx, App.css, index.css
  config/
    authClient.ts   Better Auth React client (signIn, signOut, useSession)
    container.ts    env checks + singleton wiring (API clients, store, stream registry)
  model/            pure types, DTOs, ports, columnForStatus (no React, no fetch)
  api/              JobsApiClient, RepositoriesApiClient, SseJobEventStream, parseSseFrame
  board/            Kanban feature
    LoginPage.tsx   GitHub sign-in gate
    BoardPage.tsx
    components/     kanban/, forms/, ErrorBoundary
    hooks/          useJobs, useJobActions, hydrateJobs, useBoardHydration, useRepositorySearch
    state/          jobsStore, JobStreamRegistry, applySseEvent, mappers
  components/ui/    shadcn primitives
  lib/              shared utilities (cn)
```

There is **no** `application/` layer. Hooks call `jobsApi` / `repositoriesApi` / `jobEventStream` from `config/container.ts` directly. Do not add thin `*Service` wrappers.

## Dependency rules (eslint-plugin-boundaries)

- `board` → `model`, `config`, `components`
- `api` → `model`
- `config` → `api`, `model`, `board/state` (composition root only)
- `app` → `board`, `config`, `components`
- `components` → `components`, `lib`

Configured in [`eslint.config.js`](eslint.config.js) (frontend-specific; not the shared backend rules).

## Client state

- **`jobsStore`**: external store (`useSyncExternalStore`) merging list summaries, job detail, and SSE patches into `JobCardState`.
- **`JobStreamRegistry`**: opens/closes SSE per active job (`Pending`, `Running`, `Reviewing`), reconnect with `Last-Event-ID`, refetches detail on milestone SSE events.

Hydration on load: `listJobs` → parallel `getJob` for non-terminal jobs (concurrency cap) → `registry.sync()`.

## Environment

- **`authClient.ts`**: `createAuthClient({ baseURL: VITE_API_URL })`; `App.tsx` gates on `useSession()`.
- **`container.ts`**: API clients send `credentials: 'include'` (session cookies); SSE uses the same.

Environment:

- `VITE_API_URL` — backend origin (production Railway URL; local dev `http://localhost:5173` with Vite proxy)

See `frontend/.env.example` and root `CLAUDE.md`.
