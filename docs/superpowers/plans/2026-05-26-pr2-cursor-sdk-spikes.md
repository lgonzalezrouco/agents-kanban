# PR 2 — Cursor SDK Verification Spikes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build one spike package (`spikes/auto-create-pr`) with two observation scripts, plus a `spikes/README.md` that records both spike findings, so PR 6 can wire Cursor cloud integration with a known `autoCreatePR` strategy.

**Architecture:** New top-level pnpm workspace folder `spikes/`. One private workspace package `spike-auto-create-pr` contains TypeScript scripts run via `tsx`. Scripts call real Cursor cloud agents against `https://github.com/lgonzalezrouco/agents-kanban`, log observations to stdout, and shell out to `gh pr list` for post-send PR state. Spike B's answer comes from existing SDK documentation and is recorded directly in the README — no script.

**Tech Stack:** Node 24, pnpm 11, TypeScript (strict, ES2022 target with `await using`), `@cursor/sdk`, `tsx`, `gh` CLI (for PR observation/cleanup, expected pre-installed).

**Spec:** [docs/superpowers/specs/2026-05-26-pr2-cursor-sdk-spikes-design.md](../specs/2026-05-26-pr2-cursor-sdk-spikes-design.md)

---

## File map

**Create:**

- `spikes/auto-create-pr/package.json` — workspace package manifest with two pnpm scripts.
- `spikes/auto-create-pr/tsconfig.json` — strict TS, ES2022 + ESNext.Disposable lib for `await using`.
- `spikes/auto-create-pr/src/shared.ts` — env validation, repo constant, log helpers, `gh pr list` wrapper.
- `spikes/auto-create-pr/src/plan-only-first.ts` — main spike script (plan-only first send, then implement).
- `spikes/auto-create-pr/src/code-on-first.ts` — sanity-check script (single code-producing send).
- `spikes/README.md` — human-readable findings, Spike B answered up front, Spike A filled in after running.

**Modify:**

- `pnpm-workspace.yaml` — add `spikes/*` to `packages`.

**No changes to:** root `package.json`, CI workflows, `backend/`, `frontend/`. Root `pnpm -r run` scripts skip packages that don't define the requested script, so spike package will be invisible to `typecheck/lint/test/dev`.

---

## Task 1: Add `spikes/*` to the pnpm workspace

**Files:**

- Modify: `pnpm-workspace.yaml`

- [ ] **Step 1: Update `pnpm-workspace.yaml`**

Replace the file contents with:

```yaml
packages:
  - 'backend'
  - 'frontend'
  - 'spikes/*'
allowBuilds:
  esbuild: true
  msw: false
  unrs-resolver: false
```

- [ ] **Step 2: Verify pnpm still resolves the workspace**

Run: `pnpm install`
Expected: completes without errors. No new packages installed yet (spikes/* folder doesn't exist), but pnpm should not complain about the empty glob.

If pnpm errors on the empty glob, create an empty directory `spikes/.keep` (touch a placeholder) and re-run. Note: pnpm 11 typically tolerates empty globs silently.

- [ ] **Step 3: Verify root scripts still work**

Run: `pnpm typecheck`
Expected: typecheck passes for backend and frontend; no mention of any spike package.

Run: `pnpm lint`
Expected: lint passes for backend and frontend.

- [ ] **Step 4: Commit**

```bash
git add pnpm-workspace.yaml
git commit -m "chore: add spikes/* to pnpm workspace for PR 2 spike scripts"
```

---

## Task 2: Scaffold the `spike-auto-create-pr` package

**Files:**

- Create: `spikes/auto-create-pr/package.json`
- Create: `spikes/auto-create-pr/tsconfig.json`
- Create: `spikes/auto-create-pr/.gitignore`

- [ ] **Step 1: Create the package directory**

Run: `mkdir -p spikes/auto-create-pr/src`

- [ ] **Step 2: Create `spikes/auto-create-pr/package.json`**

```json
{
  "name": "spike-auto-create-pr",
  "version": "0.0.0",
  "description": "PR 2 throwaway — verifies Cursor cloud autoCreatePR timing. Delete after PR 6 lands.",
  "private": true,
  "type": "module",
  "scripts": {
    "spike:plan-only-first": "tsx src/plan-only-first.ts",
    "spike:code-on-first": "tsx src/code-on-first.ts"
  },
  "engines": {
    "node": ">=24"
  }
}
```

Notes for the implementer:
- `private: true` keeps pnpm from ever publishing this.
- Intentionally **no** `test`, `lint`, `typecheck`, or `dev` scripts so root `pnpm -r run` calls skip this package.

- [ ] **Step 3: Create `spikes/auto-create-pr/tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "lib": ["ES2022", "ESNext.Disposable"],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "noEmit": true,
    "types": ["node"]
  },
  "include": ["src/**/*.ts"],
  "exclude": ["node_modules"]
}
```

`ESNext.Disposable` is the lib that ships the `AsyncDisposable`/`SuppressedError` types needed by `await using`.

- [ ] **Step 4: Create `spikes/auto-create-pr/.gitignore`**

```
node_modules/
*.log
```

- [ ] **Step 5: Install dependencies via pnpm**

Run from repo root:

```bash
pnpm add --filter spike-auto-create-pr @cursor/sdk
pnpm add -D --filter spike-auto-create-pr tsx @types/node typescript
```

Expected: pnpm-lock.yaml and `spikes/auto-create-pr/package.json` are updated. `spikes/auto-create-pr/node_modules/.bin/tsx` exists.

- [ ] **Step 6: Verify the package typechecks (empty src is OK)**

Run: `cd spikes/auto-create-pr && pnpm exec tsc --noEmit && cd -`
Expected: succeeds with no output (no src files yet, so nothing to typecheck — but tsc shouldn't complain).

If tsc complains about no input files, that's fine — the next task adds source files.

- [ ] **Step 7: Verify root recursive scripts still skip the spike package**

Run: `pnpm -r run typecheck 2>&1 | grep -i spike || echo "no spike output (good)"`
Expected: prints "no spike output (good)".

- [ ] **Step 8: Commit**

```bash
git add spikes/auto-create-pr/package.json spikes/auto-create-pr/tsconfig.json spikes/auto-create-pr/.gitignore pnpm-lock.yaml
git commit -m "chore: scaffold spike-auto-create-pr package with @cursor/sdk and tsx"
```

---

## Task 3: Write `src/shared.ts` (constants and helpers)

**Files:**

- Create: `spikes/auto-create-pr/src/shared.ts`

- [ ] **Step 1: Create `src/shared.ts`**

```typescript
// PR 2 throwaway — delete spikes/auto-create-pr after PR 6 lands.

import { execSync } from 'node:child_process';

export const REPO_URL = 'https://github.com/lgonzalezrouco/agents-kanban';
export const REPO_SLUG = 'lgonzalezrouco/agents-kanban';
export const STARTING_REF = 'main';
export const MODEL_ID = 'composer-2';

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === '') {
    console.error(`Missing required env var: ${name}`);
    console.error(`Usage: ${name}=... pnpm spike:<name>`);
    process.exit(1);
  }
  return value;
}

export function ts(): string {
  return new Date().toISOString();
}

export function logEvent(event: unknown): void {
  // The SDK event shape varies; print the type plus the raw object for full fidelity.
  const evType =
    typeof event === 'object' && event !== null && 'type' in event
      ? String((event as { type: unknown }).type)
      : 'unknown';
  console.log(`[${ts()}] event.type=${evType}`, JSON.stringify(event));
}

export function header(title: string): void {
  console.log(`\n=== ${title} ===`);
}

export type PrSummary = {
  number: number;
  headRefName: string;
  title: string;
  url: string;
};

export function listOpenPrs(): PrSummary[] {
  try {
    const out = execSync(
      `gh pr list --repo ${REPO_SLUG} --state open --json number,headRefName,title,url`,
      { encoding: 'utf8' },
    );
    return JSON.parse(out) as PrSummary[];
  } catch (err) {
    console.error('gh pr list failed:', err instanceof Error ? err.message : err);
    return [];
  }
}

export function printPrs(prs: PrSummary[]): void {
  if (prs.length === 0) {
    console.log('(no open PRs)');
    return;
  }
  for (const pr of prs) {
    console.log(`#${pr.number} ${pr.headRefName} — ${pr.title} — ${pr.url}`);
  }
}

export function printCleanupBlock(prs: PrSummary[]): void {
  header('Cleanup');
  if (prs.length === 0) {
    console.log('No PRs to close.');
    return;
  }
  console.log('Branches/PRs created during this run:');
  printPrs(prs);
  console.log('\nClose with:');
  for (const pr of prs) {
    console.log(`  gh pr close ${pr.number} --delete-branch --repo ${REPO_SLUG}`);
  }
}
```

Notes:
- No `dotenv`. `CURSOR_API_KEY` comes from the shell.
- `listOpenPrs` returns whatever `gh pr list` says at the moment of the call. Spike scripts must diff before/after by capturing the list twice and comparing PR numbers.

- [ ] **Step 2: Typecheck**

Run: `cd spikes/auto-create-pr && pnpm exec tsc --noEmit && cd -`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add spikes/auto-create-pr/src/shared.ts
git commit -m "feat(spike): add shared helpers for Cursor SDK spike scripts"
```

---

## Task 4: Write `src/plan-only-first.ts` (the load-bearing spike)

**Files:**

- Create: `spikes/auto-create-pr/src/plan-only-first.ts`

- [ ] **Step 1: Create `src/plan-only-first.ts`**

```typescript
// PR 2 throwaway — delete spikes/auto-create-pr after PR 6 lands.
//
// Spike A — plan-only-first: with autoCreatePR: true, does the FIRST agent.send
// (which is told to produce a plan only, no code) open a PR? Then does the
// SECOND agent.send (which is told to execute the plan) open a PR?

import { Agent, CursorAgentError } from '@cursor/sdk';
import {
  MODEL_ID,
  REPO_URL,
  STARTING_REF,
  header,
  listOpenPrs,
  logEvent,
  printCleanupBlock,
  printPrs,
  requireEnv,
  type PrSummary,
} from './shared.js';

const PLAN_PROMPT =
  'Read the repo and produce a markdown plan for adding a file `SPIKE_A_PLAN.md` containing three short bullets about the project structure. Do not write any code. Do not commit. Do not open a pull request.';

const IMPLEMENT_PROMPT =
  'Now execute the plan you just produced: create `SPIKE_A_PLAN.md` with the three bullets, commit it, and open the pull request.';

async function main(): Promise<void> {
  const apiKey = requireEnv('CURSOR_API_KEY');

  const prsBefore = listOpenPrs();
  header('Pre-run open PRs');
  printPrs(prsBefore);

  await using agent = await Agent.create({
    apiKey,
    model: { id: MODEL_ID },
    cloud: {
      repos: [{ url: REPO_URL, startingRef: STARTING_REF }],
      autoCreatePR: true,
      skipReviewerRequest: true,
    },
  });

  await runSend(agent, 'SEND #1 (plan-only)', PLAN_PROMPT);

  const prsAfterPlan = listOpenPrs();
  header('Post-plan-send open PRs (LOAD-BEARING OBSERVATION)');
  printPrs(prsAfterPlan);
  printNew(prsBefore, prsAfterPlan, 'Plan send opened');

  await runSend(agent, 'SEND #2 (implement)', IMPLEMENT_PROMPT);

  const prsAfterImplement = listOpenPrs();
  header('Post-implement-send open PRs');
  printPrs(prsAfterImplement);
  printNew(prsAfterPlan, prsAfterImplement, 'Implement send opened');

  const newPrs = diffPrs(prsBefore, prsAfterImplement);
  printCleanupBlock(newPrs);
}

async function runSend(agent: Agent, label: string, prompt: string): Promise<void> {
  header(`${label}: ${prompt}`);
  console.log(`agent.agentId=${agent.agentId}`);
  const run = await agent.send(prompt);
  console.log(`run.id=${run.id}`);

  if (run.supports('stream')) {
    for await (const event of run.stream()) {
      logEvent(event);
    }
  } else {
    console.log('(stream not supported on this run; awaiting wait() only)');
  }

  const result = await run.wait();
  console.log(`result.status=${result.status}`);
  console.log(`result=${JSON.stringify(result)}`);

  if (result.status === 'error') {
    console.error(`run failed: run.id=${result.id}`);
    process.exit(2);
  }
}

function diffPrs(before: PrSummary[], after: PrSummary[]): PrSummary[] {
  const beforeIds = new Set(before.map((p) => p.number));
  return after.filter((p) => !beforeIds.has(p.number));
}

function printNew(before: PrSummary[], after: PrSummary[], label: string): void {
  const newOnes = diffPrs(before, after);
  if (newOnes.length === 0) {
    console.log(`${label}: 0 new PRs.`);
  } else {
    console.log(`${label}: ${newOnes.length} new PR(s):`);
    printPrs(newOnes);
  }
}

try {
  await main();
} catch (err) {
  if (err instanceof CursorAgentError) {
    console.error(`startup failed: ${err.message} retryable=${err.isRetryable}`);
    process.exit(1);
  }
  console.error('unexpected error:', err);
  process.exit(1);
}
```

Notes for the implementer:
- The `await using agent` line requires the tsconfig `lib` to include `ESNext.Disposable`. If the typechecker complains that `AsyncDisposable` is not found, double-check Task 2 step 3.
- If `Agent.create` in this SDK version returns the agent directly without `await`, drop the `await` keyword on that line. The cursor-sdk skill's Pattern 2 shows it without `await`; the canonical docs show it with `await`. Match whichever the SDK exports at install time.
- The cleanup block at the end is based on `gh pr list` diffs, which catches PRs whether or not the SDK exposed them in the run result.

- [ ] **Step 2: Typecheck**

Run: `cd spikes/auto-create-pr && pnpm exec tsc --noEmit && cd -`
Expected: no errors.

If `await using` errors with "Type 'Agent' must have a '[Symbol.asyncDispose]()' method", check that `@cursor/sdk`'s installed version declares `AsyncDisposable` on the Agent type. If it doesn't, fall back to a `try { ... } finally { await agent[Symbol.asyncDispose](); }` block and remove `await using`. Both are equivalent in behavior.

If `await Agent.create(...)` errors with "'await' has no effect on the type of this expression", drop the `await` keyword. The SDK shape evolves; the cursor-sdk skill explicitly notes this can vary.

- [ ] **Step 3: Commit**

```bash
git add spikes/auto-create-pr/src/plan-only-first.ts
git commit -m "feat(spike): add plan-only-first script for autoCreatePR timing spike"
```

---

## Task 5: Write `src/code-on-first.ts` (sanity check)

**Files:**

- Create: `spikes/auto-create-pr/src/code-on-first.ts`

- [ ] **Step 1: Create `src/code-on-first.ts`**

```typescript
// PR 2 throwaway — delete spikes/auto-create-pr after PR 6 lands.
//
// Spike A sanity check: a single agent.send that produces code, with
// autoCreatePR: true. If this does NOT open a PR, the environment is
// misconfigured and plan-only-first results cannot be trusted.

import { Agent, CursorAgentError } from '@cursor/sdk';
import {
  MODEL_ID,
  REPO_URL,
  STARTING_REF,
  header,
  listOpenPrs,
  logEvent,
  printCleanupBlock,
  printPrs,
  requireEnv,
} from './shared.js';

const SANITY_PROMPT =
  'Add a file `SPIKE_A_SANITY.md` with one line that says `spike A sanity check`. Commit it and open the pull request.';

async function main(): Promise<void> {
  const apiKey = requireEnv('CURSOR_API_KEY');

  const prsBefore = listOpenPrs();
  header('Pre-run open PRs');
  printPrs(prsBefore);

  await using agent = await Agent.create({
    apiKey,
    model: { id: MODEL_ID },
    cloud: {
      repos: [{ url: REPO_URL, startingRef: STARTING_REF }],
      autoCreatePR: true,
      skipReviewerRequest: true,
    },
  });

  header(`SEND: ${SANITY_PROMPT}`);
  console.log(`agent.agentId=${agent.agentId}`);
  const run = await agent.send(SANITY_PROMPT);
  console.log(`run.id=${run.id}`);

  if (run.supports('stream')) {
    for await (const event of run.stream()) {
      logEvent(event);
    }
  } else {
    console.log('(stream not supported on this run; awaiting wait() only)');
  }

  const result = await run.wait();
  console.log(`result.status=${result.status}`);
  console.log(`result=${JSON.stringify(result)}`);

  if (result.status === 'error') {
    console.error(`run failed: run.id=${result.id}`);
    process.exit(2);
  }

  const prsAfter = listOpenPrs();
  header('Post-send open PRs');
  printPrs(prsAfter);

  const beforeIds = new Set(prsBefore.map((p) => p.number));
  const newPrs = prsAfter.filter((p) => !beforeIds.has(p.number));

  if (newPrs.length === 0) {
    console.error(
      '\nWARNING: sanity check produced NO new PR. Environment may be misconfigured. Do not run plan-only-first until this is resolved.',
    );
  } else {
    console.log(`\nSanity check passed: ${newPrs.length} new PR(s).`);
    printPrs(newPrs);
  }

  printCleanupBlock(newPrs);
}

try {
  await main();
} catch (err) {
  if (err instanceof CursorAgentError) {
    console.error(`startup failed: ${err.message} retryable=${err.isRetryable}`);
    process.exit(1);
  }
  console.error('unexpected error:', err);
  process.exit(1);
}
```

- [ ] **Step 2: Typecheck**

Run: `cd spikes/auto-create-pr && pnpm exec tsc --noEmit && cd -`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add spikes/auto-create-pr/src/code-on-first.ts
git commit -m "feat(spike): add code-on-first sanity-check script"
```

---

## Task 6: Create `spikes/README.md` skeleton (Spike B answered, Spike A blank)

**Files:**

- Create: `spikes/README.md`

- [ ] **Step 1: Create `spikes/README.md`**

```markdown
# PR 2 spikes — Cursor SDK verification

PR 2 throwaway spike code. Delete this entire `spikes/` directory after PR 6 lands.

## Purpose

Resolve two Cursor cloud behavior ambiguities that block confident wiring of PR 6 (Cursor cloud integration). One ambiguity (conversation chaining) is resolved by the cursor-sdk skill and canonical docs. The other (`autoCreatePR` timing for a plan-only first send) requires a live cloud run.

## Pre-requisites

- `CURSOR_API_KEY` env var exported in your shell.
- The Cursor account behind that key has a GitHub connection to `lgonzalezrouco/agents-kanban`. Without it, you will see `ERROR_GITHUB_NO_USER_CREDENTIALS` from the SDK.
- `gh` CLI installed and authenticated for `lgonzalezrouco/agents-kanban`.
- Expect a few minutes of cloud-agent compute per run (billable). Expect open PRs on this repo as a side effect — close them after with the printed `gh pr close` commands.

## Spike A — `autoCreatePR` timing with a plan-only first send

**Refined question (replaces the brief's framing):** With `cloud.autoCreatePR: true`, does the first `agent.send` open a PR when it produced no commits (the Plan step), or does the PR only open after a send that produces actual commits (the Implement step)?

This matters because PR 6's pipeline does Plan → optional Human Gate → Implement on a single cloud `Agent`. If a PR opens after the Plan send, the dashboard surfaces a no-op PR; that's a UX bug.

### How to run

```bash
# Sanity check first — confirms the environment is wired up
CURSOR_API_KEY=... pnpm --filter spike-auto-create-pr spike:code-on-first

# Then the load-bearing run
CURSOR_API_KEY=... pnpm --filter spike-auto-create-pr spike:plan-only-first
```

### Observed result

_Fill in after running. Capture:_

- _Did `code-on-first` open a PR? (sanity check)_
- _Did `plan-only-first` SEND #1 (plan-only) open a PR before SEND #2 ran?_
- _Did SEND #2 (implement) open a PR?_
- _Any unexpected SDK error or status?_

### Wiring decision input

_Fill in after observation. Pick one:_

- _**PR only opens when commits exist.** PR 6 can leave `autoCreatePR: true` for the full Plan + Implement run._
- _**PR opens after every completed run, even with no commits.** PR 6 must create the agent with `autoCreatePR: false`, then either (a) re-create with `autoCreatePR: true` for the implement step, or (b) drive PR creation from the implement-side server flow._

## Spike B — conversation chaining (resolved by docs, no script)

**Question:** Does a follow-up `agent.send("execute the plan")` on the same `Agent` instance see the content of the prior `agent.send("produce a plan…")` call?

**Answer: Yes.** Sources:

1. The project's `cursor-sdk` skill (`/.claude/skills/cursor-sdk/SKILL.md`), Pattern 2: explicitly chains two `agent.send` calls and states *"Follow-up keeps full conversation context."*
2. Canonical Cursor SDK docs at <https://cursor.com/docs/api/sdk/typescript>: `Agent.create` + `agent.send` is the multi-turn conversation primitive.

**Wiring decision input for PR 6:** the same `Agent` instance carries conversation across `agent.send` calls. PR 6 uses **one** cloud `Agent` for Plan + Implement so the implement send has access to the plan's conversation history.

## PR 6 wiring decision

_Single sentence, filled in after Spike A runs. Example: "PR 6 uses one cloud `Agent` for Plan + Implement; `autoCreatePR` strategy is `<X>` based on Spike A result."_

## Cleanup notes

Track any PRs the spike scripts opened against `lgonzalezrouco/agents-kanban` here. Each spike script prints copy-pasteable `gh pr close ... --delete-branch` commands at the end of its run.

_Empty until a spike has been run._
```

- [ ] **Step 2: Commit**

```bash
git add spikes/README.md
git commit -m "docs(spike): add spikes/README.md with Spike B answered and Spike A skeleton"
```

---

## Task 7: Verify CI scoping locally

**Files:** none modified. This task only verifies prior tasks didn't break anything.

- [ ] **Step 1: Run root typecheck**

Run: `pnpm typecheck`
Expected: passes. Output mentions only `backend` and `frontend`, not `spike-auto-create-pr`.

If the spike package's `typecheck` script accidentally exists, remove it from `spikes/auto-create-pr/package.json` and retry.

- [ ] **Step 2: Run root lint**

Run: `pnpm lint`
Expected: passes. No mention of spike files.

- [ ] **Step 3: Run root test**

Run: `pnpm test`
Expected: passes. No mention of spike files.

- [ ] **Step 4: Confirm the spike scripts are reachable**

Run: `pnpm --filter spike-auto-create-pr run`
Expected: pnpm lists `spike:plan-only-first` and `spike:code-on-first` as available scripts.

- [ ] **Step 5: No commit needed**

This task is purely a verification step. Move on if all four checks passed. If any failed, fix the offending spike-package script and amend the previous task's commit.

---

## Task 8: Run the spikes and record observations

**Files:**

- Modify: `spikes/README.md` (fill in Observed result, Wiring decision input, PR 6 wiring decision, Cleanup notes)

This task requires a valid `CURSOR_API_KEY` with GitHub access to `lgonzalezrouco/agents-kanban`. If you don't have one, pause this plan here and tag the user — they need to run these steps and supply the observations.

- [ ] **Step 1: Export your Cursor API key**

```bash
export CURSOR_API_KEY="cursor_..."
```

- [ ] **Step 2: Run the sanity check**

Run: `pnpm --filter spike-auto-create-pr spike:code-on-first 2>&1 | tee /tmp/spike-code-on-first.log`
Expected: completes, prints a PR URL at the end (`Sanity check passed: 1 new PR(s)`). The agent took a few minutes.

If it reports `Sanity check produced NO new PR`, **STOP**. The environment is misconfigured (typically a missing GitHub connection in the Cursor account). Resolve before proceeding. Do not run `plan-only-first` until the sanity check passes.

- [ ] **Step 3: Run the load-bearing spike**

Run: `pnpm --filter spike-auto-create-pr spike:plan-only-first 2>&1 | tee /tmp/spike-plan-only-first.log`
Expected: completes. Output contains two LOAD-BEARING blocks: "Post-plan-send open PRs" and "Post-implement-send open PRs".

The crucial observation is whether `Plan send opened` reports `0 new PRs` (PR only opens with commits) or `≥1 new PR(s)` (PR opens after every run).

- [ ] **Step 4: Edit `spikes/README.md` — fill in `Observed result`**

Replace the italicized "Fill in after running" block under Spike A's Observed result with concrete bullets. Example structure (replace the placeholders with your actual observations):

```markdown
### Observed result

- `code-on-first` opened 1 new PR: <url>. Sanity check passed.
- `plan-only-first` SEND #1 (plan-only): <0 new PRs OR 1 new PR with url>. Run status: <finished|error>.
- `plan-only-first` SEND #2 (implement): <0 or 1 new PR with url>. Run status: <finished|error>.
- Notes: <anything unexpected, e.g. the agent ignored "do not commit" and pushed anyway>.
```

- [ ] **Step 5: Edit `spikes/README.md` — fill in `Wiring decision input` for Spike A**

Pick whichever bullet matches the observation. Delete the other and the "Fill in after observation" italics. Example:

```markdown
### Wiring decision input

- **PR only opens when commits exist.** PR 6 can leave `autoCreatePR: true` for the full Plan + Implement run.
```

- [ ] **Step 6: Edit `spikes/README.md` — fill in `PR 6 wiring decision`**

Replace the italicized example with one concrete sentence combining Spike A and Spike B's conclusions. Example:

```markdown
PR 6 uses one cloud `Agent` for Plan + Implement, with `autoCreatePR: true` set at agent creation — Spike A confirmed the PR only opens after a send that produces commits.
```

- [ ] **Step 7: Edit `spikes/README.md` — fill in `Cleanup notes`**

Paste the `gh pr close <num> --delete-branch --repo lgonzalezrouco/agents-kanban` lines from the closing blocks of both spike runs.

- [ ] **Step 8: Commit the observations**

```bash
git add spikes/README.md
git commit -m "docs(spike): record Spike A observations and PR 6 wiring decision"
```

---

## Task 9: Close PRs the spikes opened

**Files:** none. This task cleans up GitHub state.

- [ ] **Step 1: List spike-created PRs**

Run: `gh pr list --repo lgonzalezrouco/agents-kanban --state open`
Expected: shows the PRs created by the spike runs (typically branch names start with `cursor/`).

- [ ] **Step 2: Close each spike PR and delete its branch**

Run the `gh pr close <num> --delete-branch --repo lgonzalezrouco/agents-kanban` commands you pasted into `spikes/README.md > Cleanup notes`. Run them one at a time.

- [ ] **Step 3: Confirm clean state**

Run: `gh pr list --repo lgonzalezrouco/agents-kanban --state open`
Expected: no spike PRs remain. Any open PRs are unrelated to PR 2.

Run: `git ls-remote origin "cursor/*"`
Expected: no `cursor/*` branches. If any remain, delete with `git push origin --delete <branch>`.

- [ ] **Step 4: No commit needed**

GitHub state is now clean. The cleanup commands were external; no local repo changes.

---

## Task 10: Final verification and PR

**Files:** none modified.

- [ ] **Step 1: Run all root checks one more time**

Run: `pnpm typecheck && pnpm lint && pnpm test && pnpm format:check`
Expected: all four pass.

- [ ] **Step 2: Confirm git is clean and on a feature branch**

Run: `git status`
Expected: working tree clean.

Run: `git branch --show-current`
Expected: a feature branch (not `main`). If currently on `main`, create one first: `git checkout -b pr2/cursor-sdk-spikes` and re-apply commits — or just rebase the work onto a new branch before opening the PR.

- [ ] **Step 3: Push and open the PR**

Run: `git push -u origin pr2/cursor-sdk-spikes`
Run:

```bash
gh pr create --title "PR 2: Cursor SDK verification spikes" --body "$(cat <<'EOF'
## Summary

- Adds `spikes/` as a pnpm workspace with one throwaway package `spike-auto-create-pr`.
- Two scripts probe Cursor cloud's `autoCreatePR` timing when the first `agent.send` produces no commits.
- `spikes/README.md` records both spike findings and the resulting wiring decision for PR 6. Spike B (conversation chaining) is resolved by the cursor-sdk skill and canonical docs; no script needed.

## Test plan

- [ ] `pnpm typecheck` passes
- [ ] `pnpm lint` passes
- [ ] `pnpm test` passes (no new tests; spike package is intentionally excluded)
- [ ] `pnpm --filter spike-auto-create-pr spike:code-on-first` ran locally and opened a sanity PR
- [ ] `pnpm --filter spike-auto-create-pr spike:plan-only-first` ran locally; observations recorded in `spikes/README.md`
- [ ] All spike-created PRs/branches closed and deleted
EOF
)"
```

Expected: the gh CLI returns a PR URL.

- [ ] **Step 4: Done**

PR is open with throwaway spike scripts and recorded findings. PR 6 can now wire Cursor cloud integration with no remaining behavioral unknowns.
