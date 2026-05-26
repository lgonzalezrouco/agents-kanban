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
