import type { NodeType } from '@/model/pipeline/NodeType.js';
import { ValueObject } from '@/model/entity/ValueObject.js';

export class PipelineNode extends ValueObject<PipelineNode> {
  constructor(
    readonly id: string,
    readonly type: NodeType,
    readonly config?: Readonly<Record<string, unknown>>,
  ) {
    super();
  }

  equals(other: PipelineNode): boolean {
    return (
      this.id === other.id && this.type === other.type && configsEqual(this.config, other.config)
    );
  }
}

function configsEqual(
  a: Readonly<Record<string, unknown>> | undefined,
  b: Readonly<Record<string, unknown>> | undefined,
): boolean {
  if (a === b) return true;
  if (a === undefined || b === undefined) return false;
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  if (aKeys.length !== bKeys.length) return false;
  return aKeys.every((key) => Object.is(a[key], b[key]));
}
