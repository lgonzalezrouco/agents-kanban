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

1. The project's `cursor-sdk` skill (`../.claude/skills/cursor-sdk/SKILL.md`), section 2 (`Agent.create(...) + agent.send(...)`): explicitly chains two `agent.send` calls and states *"Follow-up keeps full conversation context."*
2. Canonical Cursor SDK docs at <https://cursor.com/docs/api/sdk/typescript>: `Agent.create` + `agent.send` is the multi-turn conversation primitive.

**Wiring decision input for PR 6:** the same `Agent` instance carries conversation across `agent.send` calls. PR 6 uses **one** cloud `Agent` for Plan + Implement so the implement send has access to the plan's conversation history.

## PR 6 wiring decision

_Single sentence, filled in after Spike A runs. Example: "PR 6 uses one cloud `Agent` for Plan + Implement; `autoCreatePR` strategy is `<X>` based on Spike A result."_

## Cleanup notes

Track any PRs the spike scripts opened against `lgonzalezrouco/agents-kanban` here. Each spike script prints copy-pasteable `gh pr close ... --delete-branch` commands at the end of its run.

_Empty until a spike has been run._
