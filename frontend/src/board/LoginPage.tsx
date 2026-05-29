import { Button } from '@/components/ui/button.js';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.js';
import { signIn } from '@/config/authClient.js';

export function LoginPage() {
  const handleSignIn = (): void => {
    void signIn.social({
      provider: 'github',
      callbackURL: window.location.origin,
    });
  };

  return (
    <main className="flex min-h-svh flex-col items-center justify-center p-8">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Agent Dashboard</CardTitle>
          <CardDescription>Sign in with GitHub to manage jobs and pipelines.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" className="w-full" onClick={handleSignIn}>
            Sign in with GitHub
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
