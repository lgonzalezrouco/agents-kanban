import type { StatusFetcher, StatusResponse } from '../shared/status';

export type { StatusFetcher, StatusResponse };

export class GetStatusService {
  private readonly fetchStatus: StatusFetcher;

  constructor(fetchStatus: StatusFetcher) {
    this.fetchStatus = fetchStatus;
  }

  getStatus(): Promise<StatusResponse> {
    return this.fetchStatus();
  }
}
