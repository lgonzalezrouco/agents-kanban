import { Agent } from '@cursor/sdk';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CursorAgentSession } from '@/infrastructure/sdk/CursorAgentSession.js';
import { PLAN_TIMEOUT_MS } from '@/infrastructure/sdk/cursorConfig.js';
import { JobId } from '@/model/job/JobId.js';
import { Branch } from '@/model/source/Branch.js';
import { PullRequest } from '@/model/source/PullRequest.js';
import { RepositoryUrl } from '@/model/source/RepositoryUrl.js';

const { createAgent } = vi.hoisted(() => ({
  createAgent: vi.fn(),
}));

vi.mock('@cursor/sdk', () => ({
  Agent: {
    create: createAgent,
  },
  CursorAgentError: class CursorAgentError extends Error {},
}));

type PromiseOutcome<T> =
  | { readonly status: 'resolved'; readonly value: T }
  | { readonly status: 'rejected'; readonly message: string }
  | { readonly status: 'pending' };

function createDeps() {
  return {
    apiKey: 'cursor-key',
    github: {
      getDefaultBranch: vi.fn().mockResolvedValue('main'),
      findOpenPullRequest: vi.fn().mockResolvedValue(null),
      toPullRequest: vi.fn((summary: { number: number; url: string; branch: string }) =>
        PullRequest.from(summary.number, summary.url, Branch.from(summary.branch)),
      ),
    },
    progress: {
      publishProgress: vi.fn().mockResolvedValue(undefined),
    },
  };
}

function createSession(deps: ReturnType<typeof createDeps>): CursorAgentSession {
  return new CursorAgentSession(
    JobId.generate(),
    'Add a badge',
    RepositoryUrl.from('owner', 'repo'),
    deps,
  );
}

function createFinishedRun(result: {
  readonly status: 'finished';
  readonly result?: string;
  readonly git?: unknown;
}) {
  return {
    id: crypto.randomUUID(),
    supports: vi.fn((operation: string) => operation === 'stream' || operation === 'cancel'),
    stream: async function* () {
      yield {
        type: 'assistant',
        agent_id: 'bc-1',
        run_id: 'run-1',
        message: {
          role: 'assistant',
          content: [{ type: 'text', text: 'working' }],
        },
      };
    },
    wait: vi.fn().mockResolvedValue(result),
    cancel: vi.fn().mockResolvedValue(undefined),
  };
}

function createHangingRun() {
  return {
    id: 'run-hangs',
    supports: vi.fn((operation: string) => operation === 'stream' || operation === 'cancel'),
    stream: async function* () {
      await new Promise<void>(() => undefined);
    },
    wait: vi.fn().mockResolvedValue({ status: 'finished', result: '## Plan' }),
    cancel: vi.fn().mockResolvedValue(undefined),
  };
}

function createDeferred<T>() {
  let resolveValue = (_value: T): void => {
    throw new Error('Deferred promise did not initialize');
  };
  const promise = new Promise<T>((resolve) => {
    resolveValue = resolve;
  });
  return { promise, resolve: resolveValue };
}

function captureOutcome<T>(promise: Promise<T>): Promise<PromiseOutcome<T>> {
  return promise.then(
    (value) => ({ status: 'resolved' as const, value }),
    (cause: unknown) => ({
      status: 'rejected' as const,
      message: cause instanceof Error ? cause.message : String(cause),
    }),
  );
}

async function readSettledOutcome<T>(
  promise: Promise<PromiseOutcome<T>>,
): Promise<PromiseOutcome<T>> {
  const pending = Symbol('pending');
  const outcome = await Promise.race([promise, Promise.resolve(pending)]);

  return outcome === pending ? { status: 'pending' } : outcome;
}

async function flushAsyncSetup(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

describe('CursorAgentSession', () => {
  beforeEach(() => {
    createAgent.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('publishes streamed progress before returning the plan result', async () => {
    const deps = createDeps();
    const run = createFinishedRun({ status: 'finished', result: '## Plan' });
    createAgent.mockResolvedValue({
      agentId: 'bc-1',
      send: vi.fn().mockResolvedValue(run),
      [Symbol.asyncDispose]: vi.fn().mockResolvedValue(undefined),
    });

    const plan = await createSession(deps).producePlan();

    expect(plan.markdown).toBe('## Plan');
    expect(deps.progress.publishProgress).toHaveBeenCalledTimes(1);
    expect(run.wait).toHaveBeenCalledOnce();
  });

  it('reuses the plan agent during implement without refetching the default branch', async () => {
    const deps = createDeps();
    const planRun = createFinishedRun({ status: 'finished', result: '## Plan' });
    const implementRun = createFinishedRun({
      status: 'finished',
      git: {
        branches: [
          {
            repoUrl: 'https://github.com/owner/repo',
            branch: 'cursor/badge',
            prUrl: 'https://github.com/owner/repo/pull/7',
          },
        ],
      },
    });
    const agent = {
      agentId: 'bc-1',
      send: vi.fn().mockResolvedValueOnce(planRun).mockResolvedValueOnce(implementRun),
      [Symbol.asyncDispose]: vi.fn().mockResolvedValue(undefined),
    };
    createAgent.mockResolvedValue(agent);

    const session = createSession(deps);
    await session.producePlan();
    await session.implementPlan();

    expect(Agent.create).toHaveBeenCalledOnce();
    expect(deps.github.getDefaultBranch).toHaveBeenCalledOnce();
    expect(agent.send).toHaveBeenCalledTimes(2);
  });

  it('rejects and cancels when a streamed run exceeds the phase timeout', async () => {
    vi.useFakeTimers();
    const deps = createDeps();
    const run = createHangingRun();
    createAgent.mockResolvedValue({
      agentId: 'bc-1',
      send: vi.fn().mockResolvedValue(run),
      [Symbol.asyncDispose]: vi.fn().mockResolvedValue(undefined),
    });

    const promise = createSession(deps).producePlan();
    const outcome = captureOutcome(promise);
    await flushAsyncSetup();
    await vi.advanceTimersByTimeAsync(PLAN_TIMEOUT_MS);

    await expect(readSettledOutcome(outcome)).resolves.toEqual({
      status: 'rejected',
      message: 'Cursor plan run timed out',
    });
    expect(run.cancel).toHaveBeenCalledOnce();
  });

  it('rejects when agent creation exceeds the phase timeout', async () => {
    vi.useFakeTimers();
    const deps = createDeps();
    createAgent.mockReturnValue(new Promise(() => undefined));

    const promise = createSession(deps).producePlan();
    const outcome = captureOutcome(promise);
    await flushAsyncSetup();
    await vi.advanceTimersByTimeAsync(PLAN_TIMEOUT_MS);

    await expect(readSettledOutcome(outcome)).resolves.toEqual({
      status: 'rejected',
      message: 'Cursor plan run timed out',
    });
  });

  it('rejects when sending a prompt exceeds the phase timeout', async () => {
    vi.useFakeTimers();
    const deps = createDeps();
    createAgent.mockResolvedValue({
      agentId: 'bc-1',
      send: vi.fn().mockReturnValue(new Promise(() => undefined)),
      [Symbol.asyncDispose]: vi.fn().mockResolvedValue(undefined),
    });

    const promise = createSession(deps).producePlan();
    const outcome = captureOutcome(promise);
    await flushAsyncSetup();
    await vi.advanceTimersByTimeAsync(PLAN_TIMEOUT_MS);

    await expect(readSettledOutcome(outcome)).resolves.toEqual({
      status: 'rejected',
      message: 'Cursor plan run timed out',
    });
  });

  it('does not create or send an agent when aborted during startup', async () => {
    const deps = createDeps();
    const branch = createDeferred<string>();
    deps.github.getDefaultBranch.mockReturnValue(branch.promise);
    const send = vi.fn();
    createAgent.mockResolvedValue({
      agentId: 'bc-1',
      send,
      [Symbol.asyncDispose]: vi.fn().mockResolvedValue(undefined),
    });
    const controller = new AbortController();

    const promise = createSession(deps).producePlan(controller.signal);
    const outcome = captureOutcome(promise);
    controller.abort();
    branch.resolve('main');
    await flushAsyncSetup();

    await expect(readSettledOutcome(outcome)).resolves.toEqual({
      status: 'rejected',
      message: 'Cursor run aborted',
    });
    expect(Agent.create).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });
});
