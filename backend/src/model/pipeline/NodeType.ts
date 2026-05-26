export type NodeType =
  | 'plan'
  | 'implement'
  | 'review'
  | 'tests'
  | 'docs'
  | 'humanGate'
  | 'condition'
  | 'customPrompt';

export const LOCKED_NODE_TYPES = ['plan', 'implement'] as const;
export type LockedNodeType = (typeof LOCKED_NODE_TYPES)[number];

const LOCKED_NODE_TYPE_SET = new Set<NodeType>(LOCKED_NODE_TYPES);

export function isLockedNodeType(type: NodeType): boolean {
  return LOCKED_NODE_TYPE_SET.has(type);
}
