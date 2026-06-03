import vm from 'node:vm';
import { RunnerError } from '@/model/runner/RunnerError.js';

export type ConditionSandboxContext = {
  job: { task: string; status: string };
  previousOutput: string;
};

const TIMEOUT_MS = 50;

export function evaluateConditionExpression(
  expression: string,
  context: ConditionSandboxContext,
): boolean {
  const sandbox: ConditionSandboxContext = {
    job: { task: context.job.task, status: context.job.status },
    previousOutput: context.previousOutput,
  };
  try {
    const script = new vm.Script(expression);
    const result: unknown = script.runInNewContext(sandbox, { timeout: TIMEOUT_MS });
    if (typeof result !== 'boolean') {
      throw new RunnerError('Condition expression must return boolean', 'Unknown');
    }
    return result;
  } catch (cause: unknown) {
    if (cause instanceof RunnerError) throw cause;
    const message = cause instanceof Error ? cause.message : 'Condition evaluation failed';
    throw new RunnerError(message, 'Unknown');
  }
}
