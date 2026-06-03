export type PipelineExecutionContext = {
  lastOutput: string;
  chosenTargetId?: string;
};

export function createPipelineExecutionContext(): PipelineExecutionContext {
  return { lastOutput: '' };
}
