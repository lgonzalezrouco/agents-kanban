import type { RepositoryUrl } from '@/model/source/RepositoryUrl.js';

export interface DefaultBranchReader {
  getDefaultBranch(repository: RepositoryUrl): Promise<string>;
}
