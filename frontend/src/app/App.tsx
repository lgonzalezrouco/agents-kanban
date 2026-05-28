import { BoardPage } from '@/board/BoardPage.js';
import { ErrorBoundary } from '@/board/components/ErrorBoundary.js';

export default function App() {
  return (
    <ErrorBoundary>
      <BoardPage />
    </ErrorBoundary>
  );
}
