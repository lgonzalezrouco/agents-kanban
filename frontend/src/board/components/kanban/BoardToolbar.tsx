import { Button } from '@/components/ui/button';
import { Toggle } from '@/components/ui/toggle';

type BoardToolbarProps = {
  showFailed: boolean;
  onShowFailedChange: (show: boolean) => void;
  onNewTask: () => void;
};

export function BoardToolbar({ showFailed, onShowFailedChange, onNewTask }: BoardToolbarProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
      <h1 className="text-xl font-semibold tracking-tight">Agent Dashboard</h1>
      <div className="flex flex-wrap items-center gap-3">
        <Toggle
          pressed={showFailed}
          onPressedChange={onShowFailedChange}
          variant="outline"
          size="sm"
          aria-label="Show failed jobs"
        >
          Show failed
        </Toggle>
        <Button type="button" onClick={onNewTask}>
          + New Task
        </Button>
      </div>
    </header>
  );
}
