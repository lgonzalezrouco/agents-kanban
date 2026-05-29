import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { toRepositorySummaryDto } from '@/ui/http/dto/RepositorySummaryDto.js';
import type { ListRepositoriesUseCase } from '@/model/source/services/ListRepositoriesUseCase.js';

const listRepositoriesQuerySchema = z.object({
  q: z.string().optional(),
});

export interface RepositoriesRouterDeps {
  listRepositories: ListRepositoriesUseCase;
  sessionAuth: RequestHandler;
}

export function createRepositoriesRouter(deps: RepositoriesRouterDeps): Router {
  const router = Router();
  const auth = deps.sessionAuth;

  router.get('/repositories', auth, async (req, res) => {
    const query = listRepositoriesQuerySchema.parse(req.query);
    const input = query.q !== undefined ? { query: query.q } : {};
    const repos = await deps.listRepositories.execute(input);
    res.json(repos.map(toRepositorySummaryDto));
  });

  return router;
}
