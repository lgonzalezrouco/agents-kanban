import { lazy, Suspense } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import type { JobCardState } from '@/model/job/JobCardState';
import type { JobStatus } from '@/model/job/JobStatus';
import { LogTailPanel } from './LogTailPanel';
import { StageBadge } from './StageBadge';

const MarkdownContent = lazy(() =>
  import('./MarkdownContent.js').then((module) => ({ default: module.MarkdownContent })),
);

type AgentCardProps = {
  card: JobCardState;
  onApprove: () => void;
  onCancel: () => void;
  isActionPending: boolean;
};

function canCancel(status: JobStatus): boolean {
  return status === 'Pending' || status === 'Running' || status === 'Reviewing';
}

export function AgentCard({ card, onApprove, onCancel, isActionPending }: AgentCardProps) {
  const showPlan = card.plan !== null && card.status === 'WaitingApproval';
  const showApprove = card.status === 'WaitingApproval';
  const showCancel = canCancel(card.status);

  return (
    <Card size="sm" className="gap-3 py-3">
      <CardHeader className="gap-2 px-3 pb-0">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="line-clamp-2 text-sm leading-snug">{card.task}</CardTitle>
          <Badge variant="secondary" className="shrink-0 font-mono text-[0.65rem]">
            {card.repository}
          </Badge>
        </div>
        <StageBadge stage={card.stage} />
      </CardHeader>

      <CardContent className="flex flex-col gap-3 px-3">
        <LogTailPanel logTail={card.logTail} streamConnected={card.streamConnected} />

        {showPlan ? (
          <Suspense fallback={<p className="text-sm text-muted-foreground">Loading plan…</p>}>
            <MarkdownContent markdown={card.plan!.markdown} />
          </Suspense>
        ) : null}

        {card.pullRequest ? (
          <a
            href={card.pullRequest.url}
            target="_blank"
            rel="noreferrer"
            className="text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            Pull request #{card.pullRequest.number}
          </a>
        ) : null}

        {card.review ? (
          <Suspense fallback={<p className="text-sm text-muted-foreground">Loading review…</p>}>
            <MarkdownContent markdown={card.review.markdown} />
          </Suspense>
        ) : null}

        {card.reviewFailedBanner ? (
          <Alert variant="destructive">
            <AlertTitle>Review failed</AlertTitle>
            <AlertDescription>{card.reviewFailedBanner}</AlertDescription>
          </Alert>
        ) : null}

        {card.error ? (
          <Alert variant="destructive">
            <AlertTitle>Job failed</AlertTitle>
            <AlertDescription>{card.error.message}</AlertDescription>
          </Alert>
        ) : null}

        {card.actionError ? (
          <Alert variant="destructive">
            <AlertDescription>{card.actionError}</AlertDescription>
          </Alert>
        ) : null}
      </CardContent>

      {showApprove || showCancel ? (
        <CardFooter className="gap-2 px-3 py-2">
          {showApprove ? (
            <Button type="button" disabled={isActionPending} onClick={onApprove}>
              Approve
            </Button>
          ) : null}
          {showCancel ? (
            <Button type="button" variant="outline" disabled={isActionPending} onClick={onCancel}>
              Cancel
            </Button>
          ) : null}
        </CardFooter>
      ) : null}
    </Card>
  );
}
