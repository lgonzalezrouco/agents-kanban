# PR 2 — Cursor SDK verification spikes

**Date:** 2026-05-26
**Slice:** PR 2 of `agent-dashboard-brief.html` ("Cursor SDK verification spikes")
**Status:** Design approved, ready to plan implementation

## Goal

Resolve the two Cursor cloud behavior ambiguities that block confident wiring of PR 6 (Cursor cloud integration), and record the conclusions in `spikes/README.md` so PR 6 can be implemented without re-litigating these questions.

Two original questions from the brief:

- **Spike A — `autoCreatePR` timing.** Does `cloud.autoCreatePR: true` cause a PR to open after the first `agent.send`, or only after an explicit "open a PR" prompt?
- **Spike B — conversation chaining.** Does a follow-up `agent.send("execute the plan")` on the same `Agent` instance see the content of the prior `agent.send("produce a plan...")` call?

After reviewing the project's `cursor-sdk` skill and the canonical Cursor docs (via context7), **Spike B is already answered by the docs** and does not require code. Spike A remains genuinely open, and the question itself is refined here based on what the docs do say.

## Scope changes from the brief

The brief specifies two spike packages (`spikes/auto-create-pr/`, `spikes/conversation-chaining/`) plus `spikes/README.md`. This design narrows that to:

- **One spike package** — `spikes/auto-create-pr/` with two pnpm scripts.
- **`spikes/README.md`** — captures the refined Spike A question, observations after running, the Spike B doc-citation answer, and the resulting wiring decision for PR 6.

The brief acknowledges spikes are throwaway exploratory code; saving a round-trip to live Cursor cloud for a question the docs already answer is in the spirit of the slice's goal (knowledge, not code).

## Spike B — resolved by documentation, no script

The `cursor-sdk` skill's Pattern 2 (`Agent.create` + `agent.send`) explicitly chains two `agent.send` calls and states *"Follow-up keeps full conversation context"*. The canonical SDK docs (`https://cursor.com/docs/api/sdk/typescript`) document `Agent.create` + `agent.send` as the multi-turn conversation primitive for the SDK.

**Wiring decision input for PR 6:** the same `Agent` instance carries conversation across sends. PR 6 can use one cloud `Agent` for Plan + Implement, with plan-conversation history available to the implement send.

This is recorded in `spikes/README.md` with both sources cited.

## Spike A — refined question

The canonical docs describe `autoCreatePR` as *"Whether Cursor should open a pull request when the run completes."* That phrasing leaves the genuinely-load-bearing question for PR 6 unanswered:

> Does the first `agent.send` open a PR when it produced no commits (the Plan step), or does the PR only open after a send that produces actual commits (the Implement step)?

If the answer is "no PR until commits exist", PR 6 can leave `autoCreatePR: true` set for the whole job and rely on it firing naturally after the Implement send. If the answer is "a PR opens after every completed run even with no commits", PR 6 must either flip `autoCreatePR` on at Implement time or take a different approach.

The earlier "first send vs explicit prompt" framing in the brief is replaced by this commit-driven question, which is what actually shapes the wiring.

## Repository layout

```text
spikes/
  auto-create-pr/
    package.json          (workspace pkg name: "spike-auto-create-pr", private, type=module)
    tsconfig.json         (strict, no project references, no boundaries lint)
    src/
      plan-only-first.ts  (entry for `pnpm spike:plan-only-first`)
      code-on-first.ts    (entry for `pnpm spike:code-on-first`)
      shared.ts           (env validation, repo constant, log helpers)
  README.md               (human-readable findings; updated after runs)
```

- `spikes/*` added to `pnpm-workspace.yaml`.
- The spike package depends on `@cursor/sdk` (added via `pnpm add --filter spike-auto-create-pr @cursor/sdk`, per the project's pnpm rule) and `tsx` as a devDep for running TypeScript directly. tsconfig sets `target` and `lib` to a value that supports `await using` (ES2022+ with the `Disposable` lib), so disposal can use the explicit-resource-management syntax.
- No model/application/infrastructure/ui layering. Flat scripts. `eslint-plugin-boundaries` is not configured for this package.
- Header comment in every spike file: `// PR 2 throwaway — delete this directory after PR 6 lands.`

## Spike A — script behavior

Both scripts target `https://github.com/lgonzalezrouco/agents-kanban` (hardcoded constant in `shared.ts`), `startingRef: "main"`, `autoCreatePR: true`, `skipReviewerRequest: true`, `model: { id: "composer-2" }`.

### `plan-only-first.ts` — `pnpm spike:plan-only-first`

The interesting run.

1. `await using agent = await Agent.create({ ... })` for guaranteed disposal.
2. First `agent.send`:
   > *"Read the repo and produce a markdown plan for adding a file `SPIKE_A_PLAN.md` containing three short bullets about the project structure. Do not write any code. Do not commit. Do not open a pull request."*
3. Consume `run.stream()` and log every event (timestamp + type + relevant fields) to stdout.
4. `await run.wait()`, log final `result.status`, `agent.agentId`, `run.id`.
5. **Observation point 1:** call `gh pr list --repo lgonzalezrouco/agents-kanban --state open --json number,headRefName,title,url` and log the result. This is the post-Plan-send PR state — the load-bearing observation for the spike.
6. Second `agent.send`:
   > *"Now execute the plan you just produced: create `SPIKE_A_PLAN.md` with the three bullets, commit it, and open the pull request."*
7. Consume stream, `await run.wait()`, log.
8. **Observation point 2:** `gh pr list` again to capture the post-Implement-send PR state.
9. Print a closing block: `Branches/PRs to close: <list>` with `gh pr close <num> --delete-branch` commands for each PR found.

### `code-on-first.ts` — `pnpm spike:code-on-first`

Sanity check: confirms `autoCreatePR: true` works at all in this environment with a single send that produces code.

1. Same agent setup.
2. Single `agent.send`:
   > *"Add a file `SPIKE_A_SANITY.md` with one line that says `spike A sanity check`. Commit it and open the pull request."*
3. Stream, `wait()`, log.
4. `gh pr list` post-send.
5. Closing block with cleanup commands.

If `code-on-first` does not produce a PR, the environment is misconfigured (GitHub connection missing, billing, etc.) and `plan-only-first` results cannot be trusted. The sanity script lets us isolate environment issues from behavior questions.

## Error handling and lifecycle (per cursor-sdk skill)

Each script:

- Validates `CURSOR_API_KEY` is set; exits 1 with a clear message if not.
- Wraps the Agent in `await using` for guaranteed disposal on every exit path.
- Catches `CursorAgentError` separately from `result.status === "error"`:
  - `CursorAgentError` → exit 1 with `err.message` and `err.isRetryable`. Means the run never started.
  - `result.status === "error"` → exit 2 with the result printed. Means the agent did work that failed.
  - Successful terminal status → exit 0.
- Logs `agent.agentId` and `run.id` immediately after each `send()` (before streaming) so a hung stream is investigable in the Cursor dashboard.

## Observation logging format

For each `send`, log to stdout:

```text
=== SEND #1: "Read the repo and produce a plan..." ===
agent.agentId=bc-...
run.id=run-...
[timestamp] event.type=...  <relevant fields>
[timestamp] event.type=...  <relevant fields>
...
result.status=...
=== Post-send PR state ===
<gh pr list JSON output>
```

Closing block at end of every run:

```text
=== Cleanup ===
Branches/PRs created during this run:
  - #<num> <headRefName> <url>
Close with:
  gh pr close <num> --delete-branch --repo lgonzalezrouco/agents-kanban
```

## CI scoping

The root `package.json` currently uses `pnpm -r run test`, `pnpm -r run typecheck`, `pnpm -r run lint`, `pnpm -r run dev`. With pnpm 11, recursive `run` skips packages that don't define the requested script, so spike packages can be safely included in the workspace as long as they intentionally **do not define** `test`, `typecheck`, `lint`, or `dev` scripts. They only define `spike:plan-only-first`, `spike:code-on-first`, and (optionally) a default `spike` script.

`pnpm format` / `format:check` run prettier across the whole tree from the root. Spike files will be formatted by prettier like any other file — fine.

The existing CI workflow runs `pnpm typecheck` / `pnpm lint` / `pnpm test` — which will continue to skip spike packages. No CI changes are required, but the implementation must verify this empirically before merging (run each script locally and confirm no spike-package output appears).

## `spikes/README.md` content

Sections in order:

1. **Purpose** — two sentences: PR 2 throwaway spike to answer one Cursor cloud question; delete after PR 6 lands.
2. **Pre-requisites** — `CURSOR_API_KEY` env var, Cursor account must have a GitHub connection to `lgonzalezrouco/agents-kanban`, expected billable cost is a few minutes of cloud compute per run, expect open PRs on this repo as a side effect.
3. **Spike A: `autoCreatePR` with a plan-only first send** — the refined question, the two `pnpm` commands to run, an `Observed result` subsection (blank, filled in by hand after running), and a `Wiring decision input` subsection (filled in after observation).
4. **Spike B: conversation chaining — resolved by docs** — the two doc citations, no script section, wiring decision input already filled in (one `Agent` for Plan + Implement).
5. **PR 6 wiring decision** — one to two sentences combining both findings (e.g. *"PR 6 uses one cloud `Agent` for Plan + Implement, with `autoCreatePR=<true|false-then-true>` based on Spike A result"*). Filled in after Spike A runs.
6. **Cleanup notes** — running list of branches/PRs created during spike runs and the `gh pr close --delete-branch` commands to close them.

## Out of scope

- No assertions / Vitest wrapping. These are observation scripts, not tests.
- No automated PR cleanup. Scripts print the commands; the human runs them.
- No reuse from the (not-yet-built) `backend/` package — spikes are standalone.
- No `dotenv` dependency. `CURSOR_API_KEY` is set inline or in the shell.
- No persistent log files. stdout only; the human copy-pastes findings into the README.

## Risks and mitigations

- **Live billable services.** Each run costs cloud-agent time. Mitigated by making both scripts single-purpose and short, and by having `code-on-first` as a cheap sanity check before running the more involved `plan-only-first`.
- **Open PRs on this repo.** Mitigated by clear cleanup instructions and explicit closing-block output from each script.
- **Plan-only prompt may fail to be respected.** If the agent ignores "do not write code" and commits anyway, Spike A's observation is contaminated. Mitigated by making the prompt explicit and by capturing the gh-pr-list state regardless — if the plan-send produced commits we'll see it and re-interpret.
- **GitHub connection not configured for `lgonzalezrouco/agents-kanban` in the Cursor account.** Manifests as `ERROR_GITHUB_NO_USER_CREDENTIALS` per the skill. Mitigated by `code-on-first` as an environment sanity check.
- **Cursor SDK shape changes between now and run-time.** Mitigated by relying on the cursor-sdk skill for the canonical patterns; if the skill is updated, the spike should follow.

## Definition of done

- `spikes/` exists as a pnpm workspace with `auto-create-pr` package and a `README.md`.
- Both pnpm scripts (`spike:plan-only-first`, `spike:code-on-first`) run to completion locally with a valid `CURSOR_API_KEY`.
- `spikes/README.md` has the Spike B section fully filled in (doc citations) and Spike A's observation + wiring-decision sections filled in based on a real run.
- The "PR 6 wiring decision" section in the README has a concrete, one-sentence verdict.
- `pnpm typecheck` and `pnpm lint` at repo root pass and do not touch spike packages.
- Any PRs the spikes opened on this repo are closed and their branches deleted.
- Changes committed to a feature branch and merged via PR.
