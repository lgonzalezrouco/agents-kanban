import { Badge } from '@/components/ui/badge';
import type { JobStage } from '@/model/job/JobCardState';

const stageClass: Record<JobStage, string> = {
  Plan: 'status-waiting',
  Implement: 'status-running',
  Review: 'status-done',
};

type StageBadgeProps = {
  stage: JobStage;
};

export function StageBadge({ stage }: StageBadgeProps) {
  return (
    <Badge variant="outline" className={stageClass[stage]}>
      {stage}
    </Badge>
  );
}
