import type { NodeType } from '@/model/pipeline/NodeType.js';

export const RUNNABLE_NODE_TYPES = [
  'plan',
  'implement',
  'humanGate',
  'review',
] as const satisfies readonly NodeType[];

export type RunnableNodeType = (typeof RUNNABLE_NODE_TYPES)[number];
