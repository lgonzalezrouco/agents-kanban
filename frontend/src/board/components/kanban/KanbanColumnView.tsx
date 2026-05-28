import type { JobCardState } from '@/model/job/JobCardState';
import type { JobId } from '@/model/job/JobId';
import { AgentCard } from './AgentCard';

type KanbanColumnViewProps = {
  title: string;
  cards: JobCardState[];
  onApprove: (id: JobId) => void;
  onCancel: (id: JobId) => void;
  isActionPending: (id: JobId) => boolean;
};

export function KanbanColumnView({
  title,
  cards,
  onApprove,
  onCancel,
  isActionPending,
}: KanbanColumnViewProps) {
  return (
    <section className="flex min-h-0 min-w-[280px] flex-1 flex-col gap-3">
      <header className="flex items-baseline justify-between gap-2 px-1">
        <h2 className="text-sm font-semibold tracking-wide text-foreground uppercase">{title}</h2>
        <span className="font-mono text-xs text-muted-foreground">{cards.length}</span>
      </header>
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-1">
        {cards.map((card) => (
          <AgentCard
            key={card.id}
            card={card}
            onApprove={() => onApprove(card.id)}
            onCancel={() => onCancel(card.id)}
            isActionPending={isActionPending(card.id)}
          />
        ))}
      </div>
    </section>
  );
}
