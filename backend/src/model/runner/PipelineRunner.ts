import type { Job } from '@/model/job/Job.js';
import type { NodeRunner } from '@/model/runner/NodeRunner.js';
import type { NodeType } from '@/model/pipeline/NodeType.js';
import type { Pipeline } from '@/model/pipeline/Pipeline.js';
import type { PipelineNode } from '@/model/pipeline/PipelineNode.js';
import { JobStatus } from '@/model/job/JobStatus.js';
import { DomainError } from '@/model/error/DomainError.js';
import {
  createPipelineExecutionContext,
  type PipelineExecutionContext,
} from '@/model/runner/PipelineExecutionContext.js';
import { isPipelineNodeSatisfied } from '@/model/runner/pipelineNodeSatisfied.js';
import { updateLastOutput } from '@/model/runner/updateLastOutput.js';

type NodeCompletedHandler = (job: Job) => Promise<void>;

type ExecutionGraph = {
  nodeMap: Map<string, PipelineNode>;
  outgoing: Map<string, string[]>;
  remainingInDegree: Map<string, number>;
  entryIds: string[];
};

export class PipelineRunner {
  constructor(private readonly runners: ReadonlyMap<NodeType, NodeRunner>) {}

  async run(job: Job, onNodeCompleted?: NodeCompletedHandler, signal?: AbortSignal): Promise<void> {
    const ctx = createPipelineExecutionContext();
    const graph = buildExecutionGraph(job.pipeline);
    const queue = [...graph.entryIds];

    while (queue.length > 0) {
      if (shouldStopWalk(job, signal)) break;

      const nodeId = queue.shift();
      if (nodeId === undefined) break;
      const node = graph.nodeMap.get(nodeId);
      if (node === undefined) {
        throw new DomainError(`Pipeline walk encountered unknown node id: "${nodeId}"`);
      }

      const satisfied = isPipelineNodeSatisfied(job, node);
      if (!satisfied) {
        const runner = this.runners.get(node.type);
        if (!runner) {
          throw new DomainError(`No runner registered for node type: "${node.type}"`);
        }
        await runner.run(job, node, signal, ctx);
        updateLastOutput(job, node, ctx);
        if (onNodeCompleted) await onNodeCompleted(job);
      } else if (node.type === 'condition') {
        const stored = job.conditionOutcome(node.id);
        if (stored !== undefined) ctx.chosenTargetId = stored;
      }

      if (shouldStopWalk(job, signal)) break;

      const targets = resolveSuccessorTargets(job, node, graph.outgoing, ctx);
      for (const to of targets) {
        const next = (graph.remainingInDegree.get(to) ?? 0) - 1;
        graph.remainingInDegree.set(to, next);
        if (next === 0) queue.push(to);
      }
    }
  }
}

function shouldStopWalk(job: Job, signal?: AbortSignal): boolean {
  if (signal?.aborted) return true;
  return (
    job.status.equals(JobStatus.WaitingApproval) ||
    job.status.equals(JobStatus.Reviewing) ||
    job.status.equals(JobStatus.Done) ||
    job.status.equals(JobStatus.Failed)
  );
}

function buildExecutionGraph(pipeline: Pipeline): ExecutionGraph {
  const nodeMap = new Map(pipeline.nodes.map((n) => [n.id, n]));
  const outgoing = new Map<string, string[]>(pipeline.nodes.map((n) => [n.id, []]));
  const remainingInDegree = new Map<string, number>(pipeline.nodes.map((n) => [n.id, 0]));

  for (const [from, to] of pipeline.edges) {
    const bucket = outgoing.get(from);
    if (bucket === undefined) {
      throw new DomainError(`Edge references unknown node id: "${from}"`);
    }
    bucket.push(to);
    remainingInDegree.set(to, (remainingInDegree.get(to) ?? 0) + 1);
  }

  const entryIds: string[] = [];
  for (const [id, degree] of remainingInDegree) {
    if (degree === 0) entryIds.push(id);
  }

  return { nodeMap, outgoing, remainingInDegree, entryIds };
}

function resolveSuccessorTargets(
  job: Job,
  node: PipelineNode,
  outgoing: Map<string, string[]>,
  ctx: PipelineExecutionContext,
): string[] {
  const neighbors = outgoing.get(node.id) ?? [];
  if (node.type !== 'condition') return neighbors;

  const chosen = job.conditionOutcome(node.id) ?? ctx.chosenTargetId;
  if (chosen === undefined) {
    throw new DomainError(`Condition node "${node.id}" has no chosen branch`);
  }
  return [chosen];
}
