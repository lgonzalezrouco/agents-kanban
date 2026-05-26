import { getStatusService } from '@/config/container';
import { HomePage } from '@/ui/pages/HomePage';

export default function App() {
  return <HomePage getStatusService={getStatusService} />;
}
