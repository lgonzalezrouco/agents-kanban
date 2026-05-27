import { Agent, CursorAgentError } from '@cursor/sdk';
import type { Run, RunResult, SDKAgent } from '@cursor/sdk';
import type { SDKMessage } from '@cursor/sdk';
import type { JobId } from '@/model/job/JobId.js';
import type { RepositoryUrl } from '@/model/source/RepositoryUrl.js';
import { Plan } from '@/model/plan/Plan.js';
import { PullRequest } from '@/model/source/PullRequest.js';
import type { OpenPullRequestSummary } from '@/model/source/OpenPullRequestSummary.js';
import type { DefaultBranchReader } from '@/model/source/DefaultBranchReader.js';
import type { OpenPullRequestLocator } from '@/model/source/OpenPullRequestLocator.js';
import type { Logger } from '@/infrastructure/logging/Logger.js';
import type { SseEventPublisher } from '@/infrastructure/events/SseEventPublisher.js';
import {
  CURSOR_MODEL_ID,
  IMPLEMENT_TIMEOUT_MS,
  PLAN_TIMEOUT_MS,
} from '@/infrastructure/sdk/cursorConfig.js';
import { mapSdkMessageToProgress } from '@/infrastructure/sdk/mapSdkMessageToProgress.js';
import type { JobProgressPhase } from '@/model/job/events/JobProgressed.js';

const PLAN_PROMPT_PREFIX =
  'Read the repository and produce a markdown implementation plan for the following task. ' +
  'Do not write any code. Do not commit. Do not open a pull request.\n\nTask:\n';

const IMPLEMENT_PROMPT =
  'Execute the plan from our previous conversation. Implement the changes, commit them, and open a pull request.';

export class CursorPhaseError extends Error {
  constructor(
    readonly phase: JobProgressPhase,
    message: string,
  ) {
    super(message);
    this.name = 'CursorPhaseError';
  }
}

type SessionDeps = {
  readonly apiKey: string;
  readonly defaultBranchReader: DefaultBranchReader;
  readonly openPullRequestLocator: OpenPullRequestLocator;
  readonly progress: Pick<SseEventPublisher, 'publishProgress'>;
  readonly logger?: Logger;
};

type PhaseGuard = {
  readonly signal: AbortSignal;
  readonly promise: Promise<never>;
  readonly cleanup: () => void;
};

export class CursorAgentSession {
  private agent: SDKAgent | null = null;
  private activeRun: Run | null = null;
  private disposed = false;

  constructor(
    readonly jobId: JobId,
    readonly task: string,
    readonly repository: RepositoryUrl,
    private readonly deps: SessionDeps,
  ) {}

  async producePlan(signal?: AbortSignal): Promise<Plan> {
    const prompt = `${PLAN_PROMPT_PREFIX}${this.task}`;
    const result = await this.executeSend('plan', prompt, signal, PLAN_TIMEOUT_MS);
    const markdown = result.result?.trim();
    if (!markdown) {
      throw new CursorPhaseError('plan', 'Cursor plan run finished without plan text');
    }
    return new Plan(markdown, new Date());
  }

  async implementPlan(signal?: AbortSignal): Promise<PullRequest> {
    const result = await this.executeSend(
      'implement',
      IMPLEMENT_PROMPT,
      signal,
      IMPLEMENT_TIMEOUT_MS,
    );
    const branch = this.extractHeadBranch(result);
    if (!branch) {
      throw new CursorPhaseError(
        'implement',
        'Cursor implement run finished without a branch name in run.git',
      );
    }

    const fromGit = this.extractPullRequestFromGit(result, branch);
    if (fromGit) return PullRequest.fromOpenSummary(fromGit);

    const located = await this.deps.openPullRequestLocator.findOpenPullRequest(
      this.repository,
      branch,
    );
    if (!located) {
      throw new CursorPhaseError('implement', `No open pull request found for branch ${branch}`);
    }
    return PullRequest.fromOpenSummary(located);
  }

  cancel(): void {
    const run = this.activeRun;
    if (run?.supports('cancel')) {
      void run.cancel().catch(() => undefined);
    }
  }

  async dispose(): Promise<void> {
    if (this.disposed) return;
    this.disposed = true;
    this.cancel();
    const agent = this.agent;
    this.agent = null;
    this.activeRun = null;
    if (agent) {
      await agent[Symbol.asyncDispose]();
    }
  }

  private async ensureAgent(phase: JobProgressPhase, signal: AbortSignal): Promise<SDKAgent> {
    if (this.agent) return this.agent;
    const startingRef = await this.deps.defaultBranchReader.getDefaultBranch(this.repository);
    this.throwIfAborted(phase, signal);
    const repoUrl = this.toGitHubUrl(this.repository);
    this.deps.logger?.info(
      { jobId: this.jobId.toString(), repoUrl, startingRef },
      'Creating Cursor cloud agent',
    );
    try {
      this.agent = await Agent.create({
        apiKey: this.deps.apiKey,
        model: { id: CURSOR_MODEL_ID },
        cloud: {
          repos: [{ url: repoUrl, startingRef }],
          autoCreatePR: true,
          skipReviewerRequest: true,
        },
      });
      if (signal.aborted) {
        const agent = this.agent;
        this.agent = null;
        await agent[Symbol.asyncDispose]();
        throw new CursorPhaseError(phase, 'Cursor run aborted');
      }
      this.deps.logger?.info(
        { jobId: this.jobId.toString(), agentId: this.agent.agentId },
        'Cursor cloud agent created',
      );
      return this.agent;
    } catch (cause: unknown) {
      if (cause instanceof CursorAgentError) {
        throw new CursorPhaseError(phase, `Cursor agent startup failed: ${cause.message}`);
      }
      throw cause;
    }
  }

  private async executeSend(
    phase: JobProgressPhase,
    prompt: string,
    signal: AbortSignal | undefined,
    timeoutMs: number,
  ): Promise<RunResult> {
    if (this.disposed) {
      throw new CursorPhaseError(phase, 'Cursor agent session is disposed');
    }

    const guard = this.createPhaseGuard(phase, signal, timeoutMs);
    try {
      return await Promise.race([this.runPhase(phase, prompt, guard.signal), guard.promise]);
    } finally {
      guard.cleanup();
      this.activeRun = null;
    }
  }

  private async runPhase(
    phase: JobProgressPhase,
    prompt: string,
    signal: AbortSignal,
  ): Promise<RunResult> {
    const agent = await this.ensureAgent(phase, signal);
    this.throwIfAborted(phase, signal);
    const run = await this.startRun(phase, agent, prompt);
    if (signal.aborted) {
      await this.cancelActiveRun(run);
      throw new CursorPhaseError(phase, 'Cursor run aborted');
    }
    this.activeRun = run;
    return await this.collectRunResult(phase, run, signal);
  }

  private async startRun(phase: JobProgressPhase, agent: SDKAgent, prompt: string): Promise<Run> {
    let run: Run;
    try {
      run = await agent.send(prompt);
    } catch (cause: unknown) {
      if (cause instanceof CursorAgentError) {
        throw new CursorPhaseError(phase, `Cursor run startup failed: ${cause.message}`);
      }
      throw cause;
    }

    this.deps.logger?.info(
      { jobId: this.jobId.toString(), agentId: agent.agentId, runId: run.id, phase },
      'Cursor run started',
    );
    return run;
  }

  private async collectRunResult(
    phase: JobProgressPhase,
    run: Run,
    signal: AbortSignal,
  ): Promise<RunResult> {
    if (run.supports('stream')) {
      for await (const event of run.stream()) {
        this.throwIfAborted(phase, signal);
        await this.publishSdkMessage(phase, event);
      }
    }

    this.throwIfAborted(phase, signal);
    const result = await run.wait();
    if (result.status === 'finished') return result;

    const statusMessage = `Cursor ${phase} run ended with status ${result.status}`;
    throw new CursorPhaseError(phase, statusMessage);
  }

  private createPhaseGuard(
    phase: JobProgressPhase,
    signal: AbortSignal | undefined,
    timeoutMs: number,
  ): PhaseGuard {
    const controller = new AbortController();
    let timeout: ReturnType<typeof setTimeout> | null = null;
    let onAbort: (() => void) | null = null;
    const promise = new Promise<never>((_, reject) => {
      timeout = setTimeout(() => {
        controller.abort();
        this.cancel();
        reject(new CursorPhaseError(phase, `Cursor ${phase} run timed out`));
      }, timeoutMs);
      if (!signal) return;
      onAbort = () => {
        controller.abort();
        this.cancel();
        reject(new CursorPhaseError(phase, 'Cursor run aborted'));
      };
      signal.addEventListener('abort', onAbort, { once: true });
      if (signal.aborted) onAbort();
    });
    return {
      signal: controller.signal,
      promise,
      cleanup: () => {
        if (timeout) clearTimeout(timeout);
        if (signal && onAbort) signal.removeEventListener('abort', onAbort);
      },
    };
  }

  private throwIfAborted(phase: JobProgressPhase, signal: AbortSignal): void {
    if (signal.aborted) throw new CursorPhaseError(phase, 'Cursor run aborted');
  }

  private async publishSdkMessage(phase: JobProgressPhase, message: SDKMessage): Promise<void> {
    const progress = mapSdkMessageToProgress(this.jobId, phase, message);
    if (!progress) return;
    await this.deps.progress.publishProgress(this.jobId, progress);
  }

  private async cancelActiveRun(run: Run): Promise<void> {
    if (!run.supports('cancel')) return;
    try {
      await run.cancel();
    } catch {
      // Cancellation is best-effort; wait() still resolves terminal state.
    }
  }

  private extractHeadBranch(result: RunResult): string | undefined {
    const repoUrl = this.toGitHubUrl(this.repository);
    const branches = result.git?.branches ?? [];
    const match = branches.find((entry) => entry.repoUrl === repoUrl) ?? branches[0];
    return match?.branch;
  }

  private extractPullRequestFromGit(
    result: RunResult,
    branch: string,
  ): OpenPullRequestSummary | null {
    const repoUrl = this.toGitHubUrl(this.repository);
    const branches = result.git?.branches ?? [];
    const match = branches.find((entry) => entry.repoUrl === repoUrl) ?? branches[0];
    const prUrl = match?.prUrl;
    if (!prUrl) return null;

    const number = this.parsePullRequestNumber(prUrl);
    if (!number) return null;

    return { number, url: prUrl, branch };
  }

  private parsePullRequestNumber(url: string): number | null {
    const match = /\/pull\/(\d+)(?:$|[?#])/u.exec(url);
    if (!match?.[1]) return null;
    const number = Number.parseInt(match[1], 10);
    return Number.isInteger(number) && number > 0 ? number : null;
  }

  private toGitHubUrl(repository: RepositoryUrl): string {
    return `https://github.com/${repository.owner}/${repository.repo}`;
  }
}
