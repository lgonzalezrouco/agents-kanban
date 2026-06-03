export type ReviewerModel = 'opus-4.7' | 'sonnet-4.6' | 'haiku-4.5';

export type PipelineNodeDto =
  | { id: string; type: 'plan' }
  | { id: string; type: 'implement' }
  | { id: string; type: 'humanGate' }
  | { id: string; type: 'review'; config: { model: ReviewerModel } };

export type PipelineDto = {
  nodes: PipelineNodeDto[];
  edges: [string, string][];
};

export type PipelineNodeResponseDto = {
  id: string;
  type: string;
  config?: Record<string, unknown>;
};

export type PipelineResponseDto = {
  nodes: PipelineNodeResponseDto[];
  edges: [string, string][];
};
