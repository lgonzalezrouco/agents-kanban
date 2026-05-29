import { BoardPage } from '@/board/BoardPage.js';
import { AuthLoading } from '@/board/AuthLoading.js';
import { LoginPage } from '@/board/LoginPage.js';
import { ErrorBoundary } from '@/board/components/ErrorBoundary.js';
import { useSession } from '@/config/authClient.js';

export default function App() {
  const { data: session, isPending } = useSession();

  if (isPending) {
    return <AuthLoading />;
  }

  if (!session) {
    return <LoginPage />;
  }

  return (
    <ErrorBoundary>
      <BoardPage />
    </ErrorBoundary>
  );
}
