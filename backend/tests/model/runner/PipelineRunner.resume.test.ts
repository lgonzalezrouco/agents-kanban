import { describe, it, expect, vi } from 'vitest';
import { PipelineRunner } from '@/model/runner/PipelineRunner.js';
import { Job } from '@/model/job/Job.js';
import { JobStatus } from '@/model/job/JobStatus.js';
import { RepositoryUrl } from '@/model/source/RepositoryUrl.js';
import type { NodeRunner } from '@/model/runner/NodeRunner.js';
import type { NodeType } from '@/model/pipeline/NodeType.js';
import { Pipeline } from '@/model/pipeline/Pipeline.js';
import { PipelineNode } from '@/model/pipeline/PipelineNode.js';
import { FakePlanRunner } from '@/infrastructure/runners/fakes/FakePlanRunner.js';
import { FakeImplementRunner } from '@/infrastructure/runners/fakes/FakeImplementRunner.js';
import { HumanGateRunner } from '@/infrastructure/runners/HumanGateRunner.js';
import { ConditionRunner } from '@/infrastructure/runners/ConditionRunner.js';
import * as sandbox from '@/infrastructure/runners/ConditionExpressionSandbox.js';
import { makePlan, makePR } from '../../application/helpers.js';

const repo = RepositoryUrl.from('owner', 'repo');

function pipelineWithGateOnImplementBranch(): Pipeline {
  return Pipeline.create(
    [
      new PipelineNode('plan-1', 'plan'),
      new PipelineNode('cond', 'condition', {
        expression: 'true',
        trueBranch: 'gate-1',
        falseBranch: 'impl-skip',
      }),
      new PipelineNode('gate-1', 'humanGate'),
      new PipelineNode('impl-skip', 'implement'),
      new PipelineNode('impl-1', 'implement'),
    ],
    [
      ['plan-1', 'cond'],
      ['cond', 'gate-1'],
      ['cond', 'impl-skip'],
      ['gate-1', 'impl-1'],
    ],
  );
}

describe('PipelineRunner resume with condition', () => {
  it('does not re-evaluate condition after approve', async () => {
    const evaluateSpy = vi.spyOn(sandbox, 'evaluateConditionExpression');
    const planRunner = new FakePlanRunner();
    const implRunner = new FakeImplementRunner();
    planRunner.setResult(makePlan());
    implRunner.setResult(makePR());
    const runners = new Map<NodeType, NodeRunner>([
      ['plan', planRunner],
      ['implement', implRunner],
      ['humanGate', new HumanGateRunner()],
      ['condition', new ConditionRunner()],
    ]);
    const runner = new PipelineRunner(runners);
    const job = Job.create('task', repo, pipelineWithGateOnImplementBranch());
    job.start();

    await runner.run(job);
    expect(job.status.equals(JobStatus.WaitingApproval)).toBe(true);
    expect(evaluateSpy).toHaveBeenCalledTimes(1);

    job.approve();
    await runner.run(job);

    expect(evaluateSpy).toHaveBeenCalledTimes(1);
    expect(job.pullRequest).not.toBeNull();
    evaluateSpy.mockRestore();
  });
});
