import { BoardPage } from '@/ui/pages/BoardPage';
import { ErrorBoundary } from '@/ui/components/ErrorBoundary';

export default function App() {
  return (
    <ErrorBoundary>
      <BoardPage />
    </ErrorBoundary>
  );
}
