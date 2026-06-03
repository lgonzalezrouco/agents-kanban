# Backend architecture

The Agent Dashboard backend is a Node + Express API that runs jobs through a **Plan → optional Human Gate → Implement → optional Review** pipeline, streams domain events over SSE, and integrates with the Cursor SDK and GitHub.

Use the brief’s four-layer vocabulary. Do not relabel layers as DDD, Hexagonal, Clean, or Onion.

## Directory layout

```text
src/
  main.ts                 composition root — wires env, repos, runners, use cases, HTTP app
  config/
    env.ts                only file that reads process.env (zod-validated)
  model/                  pure domain: entities, value objects, events, ports, PipelineRunner
    job/                  Job aggregate, JobStatus, JobRepository port, use-case interfaces
    pipeline/             Pipeline, NodeType, buildDefaultPipeline
    runner/               NodeRunner, PlanRunner, ImplementRunner, PipelineRunner
    plan/ implement/ review/ source/ …
  application/            use-case implementations (*UseCaseImpl); coordinates model, no business rules
  infrastructure/         I/O: persistence, Cursor SDK, GitHub, SSE, BackgroundJobLauncher, NodeRunners
    auth/                   Better Auth factory, Postgres pool, GitHub allowlist parser
    runners/              one file per node type (register in main.ts; never edit PipelineRunner)
    sdk/                    Cursor agent session, plan/implement services
    github/                 repository list, default branch, open PR lookup
    events/                 SseEventPublisher
    persistence/            InMemoryJobRepository (v1)
  ui/
    http/                 Express routes, DTOs, auth middleware, error handler
```

## Layer rules

| Layer              | Responsibility                                          | May import                             |
| ------------------ | ------------------------------------------------------- | -------------------------------------- |
| **Model**          | Business rules, `Job` state machine, `Pipeline`, events | `model` only                           |
| **Application**    | One `*UseCaseImpl` per HTTP use case; orchestration     | `application`, `model`                 |
| **Infrastructure** | External systems, `NodeRunner` adapters, persistence    | `infrastructure`, `model`              |
| **UI**             | HTTP: validate with zod, call use case, serialize DTOs  | `ui`, `application`, `model`, `config` |

Dependency direction is one-way (top → bottom). Enforced by `eslint-plugin-boundaries` via [`eslint.config.shared.js`](../eslint.config.shared.js).

**Wiring:** only [`main.ts`](src/main.ts) constructs infrastructure and use cases. Routes receive deps from `createApp`; they do not `new` repositories or SDK clients.

## Request flow

```mermaid
flowchart TB
  Client[HTTP client] --> Router[ui/http routes]
  Router --> UseCase[application *UseCaseImpl]
  UseCase --> Job[model Job / Pipeline]
  UseCase --> Infra[infrastructure]
  Infra --> Cursor[Cursor SDK]
  Infra --> GitHub[GitHub API]
  Job --> Events[domain events]
  Events --> SSE[SseEventPublisher]
  SSE --> Stream[GET /jobs/:id/stream]
```

- **Mutations** (`POST /jobs`, approve, cancel): UI → use case → `Job` / `PipelineRunner` → persistence; long work runs via `BackgroundJobLauncher`.
- **SSE:** `StreamJobEventsUseCaseImpl` subscribes clients to `SseEventPublisher`; frames built in `domainEventToSseFrame`.

## Pipeline and node types

- Default pipeline from `buildDefaultPipeline` (plan → human gate → implement). Clients send the graph on `POST /jobs` as `{ task, repository, pipeline }`.
- **`PipelineRunner`** traverses the graph with in-degree scheduling; at **`condition`** nodes it follows exactly one branch (`trueBranch` / `falseBranch` target ids). Add behavior by adding a **`NodeRunner`** under `infrastructure/runners/` and registering it in `main.ts` — do not modify `PipelineRunner` except for graph-walk fixes.
- **`ConditionRunner`** evaluates `config.expression` in a sandboxed `node:vm` context (`previousOutput`, `job.task`, `job.status`); outcomes persist on **`Job`** for resume.
- Plan and Implement share one Cursor cloud agent (`CursorAgentSessionRegistry`) so plan context is available when implementing.

`NodeType`: `'plan' | 'implement' | 'review' | 'tests' | 'docs' | 'humanGate' | 'condition' | 'customPrompt'`.

## HTTP surface

Better Auth at `/api/auth/*` (mounted before `express.json`). Job/repo routes use `createSessionAuth` — httpOnly session cookies, no `X-Api-Key`.

```text
ALL    /api/auth/*           (Better Auth)
GET    /repositories?q=
POST   /jobs
GET    /jobs
GET    /jobs/:id
GET    /jobs/:id/stream     (SSE; Last-Event-ID resume)
POST   /jobs/:id/approve    (returns job JSON)
POST   /jobs/:id/cancel
```

Target repository comes from `POST /jobs` body (`RepositoryUrl`), not from env.

## Domain conventions

- **`Job`** is the only entry point for job state changes; illegal transitions throw `DomainError`.
- Fallible use-case results use `Result<T, E>` from `model/result/Result.ts`.
- Review failure is **non-fatal**: job can still reach `Done`; emit `ReviewFailed` on SSE.
- Vocabulary: **Job, Pipeline, Node, Plan, Implement, Review, Human Gate, Pull Request, Repository** — no synonyms (`Task`, `Workflow`, `Agent` for job).

## Authentication (Better Auth)

GitHub OAuth via [`infrastructure/auth/createAuth.ts`](src/infrastructure/auth/createAuth.ts). Sessions are httpOnly cookies; the Postgres pool lives in [`createAuthPool.ts`](src/infrastructure/auth/createAuthPool.ts) (`prepare: false` for Supabase transaction pooler).

Schema migrations: `pnpm db:migrate` at repo root (compiles then runs [`scripts/run-auth-migrate.ts`](../scripts/run-auth-migrate.ts) via `getMigrations`; uses `DATABASE_URL_MIGRATE`). Railway `preDeployCommand` runs `db:migrate:run` against compiled `dist/` (image already built). Local Postgres: `postgres:18-alpine` in `docker-compose.yml`. CI job `db-migrate` applies migrations against ephemeral Postgres 18.

Production: `pnpm --filter backend build` (`tsc` + `tsc-alias` → `dist/`), `start` runs `node dist/src/main.js`. Dev uses `tsx watch src/main.ts`.

After migrate, Postgres holds Better Auth tables including:

- `user` — dashboard users (includes `githubLogin` from allowlist enforcement)
- `session` — active sessions (`storeSessionInDatabase: true`)
- `account` — linked OAuth provider accounts (GitHub)

Protected routes use [`sessionAuth.ts`](src/ui/http/middleware/sessionAuth.ts); integration tests inject [`testSessionAuth.ts`](src/ui/http/middleware/testSessionAuth.ts).

## Environment

Validated in [`config/env.ts`](src/config/env.ts):

- `CURSOR_API_KEY`
- `ANTHROPIC_API_KEY` (review runner when enabled)
- `GITHUB_TOKEN` (`repo`, `read:user`)
- `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`
- `DATABASE_URL`, `DATABASE_URL_MIGRATE`
- `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`
- `AUTH_ALLOWED_GITHUB_LOGINS` (comma-separated GitHub logins)
- `CORS_ORIGIN`
- `PORT` (Railway)

See root `CLAUDE.md` and `.env.example`.

## Tests

Vitest under `backend/tests/`: model, application, infrastructure, integration (HTTP + SSE). Boundaries rules are relaxed for `tests/**`.
