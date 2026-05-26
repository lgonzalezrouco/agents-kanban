import { GetStatusService } from '../application/GetStatusService';
import { createStatusFetcher } from '../infrastructure/api/StatusApiClient';

const apiUrl = import.meta.env.VITE_API_URL ?? '';
const apiKey = import.meta.env.VITE_DASHBOARD_SECRET ?? '';

if (!apiKey) {
  throw new Error('VITE_DASHBOARD_SECRET must be set');
}

export const getStatusService = new GetStatusService(createStatusFetcher(apiUrl, apiKey));
