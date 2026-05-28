import { useState } from 'react';
import { signOut } from '@/config/authClient.js';
import { Button } from '@/components/ui/button';
import { Toggle } from '@/components/ui/toggle';

type BoardToolbarProps = {
  showFailed: boolean;
  onShowFailedChange: (show: boolean) => void;
  onNewTask: () => void;
};

export function BoardToolbar({ showFailed, onShowFailedChange, onNewTask }: BoardToolbarProps) {
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async (): Promise<void> => {
    setIsSigningOut(true);
    try {
      await signOut();
      window.location.assign('/');
    } catch (error) {
      setIsSigningOut(false);
      console.error('Sign-out failed:', error);
    }
  };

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
        <Button
          type="button"
          onClick={() => {
            void handleSignOut();
          }}
          variant="outline"
          disabled={isSigningOut}
        >
          Sign out
        </Button>
      </div>
    </header>
  );
}
