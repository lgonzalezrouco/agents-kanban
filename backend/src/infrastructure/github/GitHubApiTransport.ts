import { DomainError } from '@/model/error/DomainError.js';

export class GitHubApiTransport {
  constructor(private readonly token: string) {}

  async request(url: string): Promise<Response> {
    return fetch(url, {
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${this.token}`,
        'X-GitHub-Api-Version': '2022-11-28',
      },
    });
  }

  formatApiError(operation: string, status: number, body: unknown): DomainError {
    const apiMessage = this.readApiMessage(body);
    const message = apiMessage ?? 'GitHub API request failed';
    return new DomainError(`GitHub ${operation} failed (${status}): ${message}`);
  }

  private readApiMessage(body: unknown): string | undefined {
    if (typeof body !== 'object' || body === null || !('message' in body)) {
      return undefined;
    }
    const raw = body.message;
    return typeof raw === 'string' ? raw : undefined;
  }
}
