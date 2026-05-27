# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Documentation lookup (Context7)

When you need library, framework, SDK, API, or CLI documentation — setup steps, config options, signatures, migrations, or library-specific debugging — use **Context7** (the `context7` MCP server) instead of relying on training data or web search. Prefer it for React, Express, Vite, Vitest, Zod, `@cursor/sdk`, Octokit, Railway, Vercel, and similar dependencies in this repo.

For the **Cursor TypeScript SDK** specifically, the canonical reference is <https://cursor.com/es/docs/sdk/typescript>. Use it (alongside the `cursor-sdk` skill) for `Agent.create`, `Agent.prompt`, `Agent.resume`, `agent.send`, `run.stream`, error types, and runtime configuration.

## Dependencies (pnpm)

**Never add or bump dependencies by editing `package.json` by hand.** Always use pnpm so the lockfile stays correct:

```bash
# Root devDependency (whole workspace)
pnpm add -D -w <pkg>

# Backend or frontend package
pnpm add --filter backend <pkg>
pnpm add -D --filter frontend <pkg>
```

Use `pnpm remove` / `pnpm add -D` the same way — with `-w` or `--filter <package>`. After changes, commit both `package.json` and `pnpm-lock.yaml`.

## What this repo will become

A cloud-hosted dashboard ("Agent Dashboard") that launches Cursor SDK cloud agents against any GitHub repo and runs them through a **Plan → optional Human Gate → Implement → optional Review** pipeline, with a Kanban UI streaming live progress over SSE. v2 adds a React Flow workflow editor for arbitrary node graphs.

Two packages, deployed independently:

- `backend/` — Node + Express + TypeScript, run via `tsx`, deployed to **Railway**.
- `frontend/` — Vite + React + TypeScript, deployed to **Vercel**.

## Architecture rules (non-negotiable)

The brief specifies a **four-layer** style — UI → Application → Model → Infrastructure — with its own vocabulary. Do not relabel it as DDD, Hexagonal, Clean, or Onion; use the brief's terms.

- **Model** (`src/model/`): pure TypeScript. No framework imports, no I/O, no `process.env`, no `fetch`, no `@cursor/sdk`, no `octokit`, no `react`, no `express`. Holds entities (`Job`, `Pipeline`), value types (`JobId`, `JobStatus`, `RepositoryUrl`, `NodeType`, `Branch`, `PullRequest`, `Plan`, `Review`), events, and storage _interfaces_ (e.g. `JobRepository`).
- **Application** (`src/application/`): one service per use case (`CreateJobService`, `RunJobService`, `ApproveHumanGateService`, `CancelJobService`, `ListRepositoriesService`, `GetJobService`, `StreamJobEventsService`). Coordinates model objects; contains no business rules.
- **Infrastructure** (`src/infrastructure/`): SDK wrappers (`CursorPlanService`, `CursorImplementService`, `AnthropicReviewService`, `GitHubRepositoryReader`), persistence (`InMemoryJobRepository` for v1, Postgres later), `NodeRunner` implementations (one file per `NodeType`), and the SSE event publisher. The only layer that talks to the outside world.
- **UI** (`src/ui/`): Express controllers (backend) or React components (frontend). Validates input with zod, calls an application service, renders/serializes the result. No business rules.

Dependency direction is one-way: each layer imports only the layers beneath it. Enforced at lint time with `eslint-plugin-boundaries` — any cross-layer violation is a build error. Wiring happens once in `src/main.ts` (backend) / `src/config/container.ts` (frontend); nowhere else instantiates infrastructure.

## Vocabulary

Every identifier matches a term from the brief: **Job, Pipeline, Node, Plan, Implement, Review, Human Gate, Pull Request, Repository**. No abbreviations, no synonyms (no `Task` for `Job`, no `Workflow` for `Pipeline`, no `Agent` for `Job`).

`JobStatus` is `Pending | Running | WaitingApproval | Reviewing | Done | Failed`. `NodeType` is `'plan' | 'implement' | 'review' | 'tests' | 'docs' | 'humanGate' | 'condition' | 'customPrompt'`.

## Code-quality rules from the brief

- **Adding a new node type means adding a new `NodeRunner` file** and registering it. Never edit `PipelineRunner`.
- One class per file, one responsibility. Functions ≤ 20 lines.
- TypeScript `strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`. No `any`, no `as` casts, no magic strings — use string-literal unions and enums.
- Fallible operations return `Result<T, E>` from `shared/Result.ts`. Comments explain _why_, never _what_.
- `config/env.ts` is the only file allowed to read `process.env`; validate with zod.
- `Job` is the **only** entry point for state changes. Illegal transitions throw. `Pipeline` rejects cycles and refuses to remove locked nodes (Plan and Implement are locked).
- Plan and Implement runners share **one** Cursor cloud agent so plan-conversation history is available when implementing. (PR 2 spike confirms the exact wiring.)
- Reviewer failure is **non-fatal**: the job still reaches `Done` and the frontend gets a `review.failed` SSE event.

## HTTP surface

All endpoints sit behind a shared-secret middleware that checks `X-Api-Key: $DASHBOARD_SECRET`.

```text
GET    /github/repos
POST   /jobs
GET    /jobs
GET    /jobs/:id
GET    /jobs/:id/stream   (SSE, supports Last-Event-ID resume)
POST   /jobs/:id/approve
POST   /jobs/:id/cancel
```

The target repo is **not** an env var — it travels in the `POST /jobs` body as a `RepositoryUrl` and is passed to the agent at runtime.

## Environment variables

Validated by zod in `backend/src/config/env.ts`:

- `CURSOR_API_KEY` — Cursor SDK
- `ANTHROPIC_API_KEY` — reviewer step
- `GITHUB_TOKEN` — scopes `repo` + `read:user`
- `DASHBOARD_SECRET` — shared secret matched against `X-Api-Key`
- `PORT` — set by Railway

## Build / test commands

From repo root (Node 24, pnpm 11):

- `pnpm typecheck` — `tsc` in both packages
- `pnpm lint` — ESLint + `eslint-plugin-boundaries`
- `pnpm test` — Vitest
- `pnpm format:check` / `pnpm format` — Prettier
- `pnpm build` — production frontend build
- `pnpm dev` — both packages in parallel

Check each package’s `package.json` before assuming scripts exist.

## Available skills relevant to this project

The repo has `skills-lock.json` pinning these skills (loaded automatically):

- `cursor-sdk` — use whenever writing code against `@cursor/sdk` (`Agent.create`, `Agent.prompt`, `agent.send`, `run.stream`, etc.). The SDK evolves; trust the skill over training memory.
- `use-railway` — for backend deploys, env var management, build failures.
- `deploy-to-vercel` — for frontend deploys.
- `frontend-design` — for the Kanban UI and React Flow editor.
- `vercel-react-best-practices` — performance patterns for the React frontend.
- `github-actions-docs` — for the github actions CI/CD documentation.
