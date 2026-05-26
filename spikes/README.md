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

Run date: 2026-05-26

- **`code-on-first` (sanity):** opened PR #2 (`cursor/spike-a-sanity-7dd4`). Environment confirmed working.
- **`plan-only-first` SEND #1 (plan-only):** agent read the repo and produced a markdown plan. No commits. **0 new PRs opened.**
- **`plan-only-first` SEND #2 (implement):** agent created `SPIKE_A_PLAN.md`, committed, pushed, and opened PR #3 (`cursor/spike-a-plan-8fb5`). **1 new PR opened.**
- Both runs: `result.status=finished`, no `CursorAgentError`.

### Wiring decision input

**PR only opens when commits exist.** After a plan-only send (no commits), `autoCreatePR: true` does nothing. The PR only materialises after the send that produces actual commits. PR 6 can leave `autoCreatePR: true` set for the whole job.

## Spike B — conversation chaining (resolved by docs, no script)

**Question:** Does a follow-up `agent.send("execute the plan")` on the same `Agent` instance see the content of the prior `agent.send("produce a plan…")` call?

**Answer: Yes.** Sources:

1. The project's `cursor-sdk` skill (`../.claude/skills/cursor-sdk/SKILL.md`), section 2 (`Agent.create(...) + agent.send(...)`): explicitly chains two `agent.send` calls and states _"Follow-up keeps full conversation context."_
2. Canonical Cursor SDK docs at <https://cursor.com/docs/api/sdk/typescript>: `Agent.create` + `agent.send` is the multi-turn conversation primitive.

**Wiring decision input for PR 6:** the same `Agent` instance carries conversation across `agent.send` calls. PR 6 uses **one** cloud `Agent` for Plan + Implement so the implement send has access to the plan's conversation history.

## PR 6 wiring decision

PR 6 uses one cloud `Agent` for Plan + Implement with `autoCreatePR: true` set for the full job; the PR opens naturally after the Implement send (the only send that produces commits) and never fires after the plan-only send.

## Cleanup notes

Track any PRs the spike scripts opened against `lgonzalezrouco/agents-kanban` here. Each spike script prints copy-pasteable `gh pr close ... --delete-branch` commands at the end of its run.

- PR #2 `cursor/spike-a-sanity-7dd4` — Add SPIKE_A_SANITY.md — opened by `code-on-first`
- PR #3 `cursor/spike-a-plan-8fb5` — docs: add SPIKE_A_PLAN.md — opened by `plan-only-first`

```bash
gh pr close 2 --delete-branch --repo lgonzalezrouco/agents-kanban
gh pr close 3 --delete-branch --repo lgonzalezrouco/agents-kanban
```
