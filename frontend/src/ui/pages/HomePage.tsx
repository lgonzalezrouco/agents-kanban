import { useEffect, useState } from 'react';
import type { GetStatusService } from '@/application/GetStatusService';
import type { StatusResponse } from '@/shared/status';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';

type ViewState =
  | { kind: 'loading' }
  | { kind: 'success'; data: StatusResponse }
  | { kind: 'error'; message: string };

type HomePageProps = {
  getStatusService: GetStatusService;
};

export function HomePage({ getStatusService }: HomePageProps) {
  const [view, setView] = useState<ViewState>({ kind: 'loading' });

  useEffect(() => {
    let cancelled = false;
    getStatusService
      .getStatus()
      .then((data) => {
        if (!cancelled) setView({ kind: 'success', data });
      })
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : 'Unknown error';
        if (!cancelled) setView({ kind: 'error', message });
      });
    return () => {
      cancelled = true;
    };
  }, [getStatusService]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background p-8 text-foreground">
      <h1 className="text-2xl font-semibold">Agent Dashboard</h1>
      {view.kind === 'loading' && (
        <div className="flex items-center gap-2">
          <Spinner />
          <span>Connecting to backend…</span>
        </div>
      )}
      {view.kind === 'success' && (
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Backend status</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <p>Status: {view.data.status}</p>
            <p>Service: {view.data.service}</p>
          </CardContent>
        </Card>
      )}
      {view.kind === 'error' && (
        <Alert variant="destructive" className="w-full max-w-md">
          <AlertTitle>Could not reach backend</AlertTitle>
          <AlertDescription>{view.message}</AlertDescription>
        </Alert>
      )}
    </main>
  );
}
