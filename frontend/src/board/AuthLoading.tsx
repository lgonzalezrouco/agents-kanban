import { Spinner } from '@/components/ui/spinner.js';

export function AuthLoading() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-2 text-muted-foreground">
      <Spinner className="size-6" />
      <p className="text-sm">Loading session…</p>
    </main>
  );
}
