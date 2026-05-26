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
import type { SDKAgent } from '@cursor/sdk';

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

async function runSend(agent: SDKAgent, label: string, prompt: string): Promise<void> {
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
