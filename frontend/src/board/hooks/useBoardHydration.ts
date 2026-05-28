import { useCallback, useEffect, useState } from 'react';
import { jobStreamRegistry, jobsApi, jobsStore } from '@/config/container.js';
import { hydrateJobs, isUnauthorizedError } from './hydrateJobs.js';

async function runHydrate(
  setIsHydrating: (value: boolean) => void,
  setIsUnauthorized: (value: boolean) => void,
  isCancelled: () => boolean = () => false,
): Promise<void> {
  setIsHydrating(true);
  try {
    await hydrateJobs(jobsApi, jobsStore, jobStreamRegistry);
    if (!isCancelled()) setIsUnauthorized(false);
  } catch (err) {
    if (!isCancelled() && isUnauthorizedError(err)) {
      setIsUnauthorized(true);
    }
  } finally {
    if (!isCancelled()) setIsHydrating(false);
  }
}

export function useBoardHydration(): {
  isHydrating: boolean;
  isUnauthorized: boolean;
  reload: () => Promise<void>;
} {
  const [isHydrating, setIsHydrating] = useState(true);
  const [isUnauthorized, setIsUnauthorized] = useState(false);

  const reload = useCallback(() => runHydrate(setIsHydrating, setIsUnauthorized), []);

  useEffect(() => {
    let cancelled = false;
    jobStreamRegistry.sync();
    void runHydrate(setIsHydrating, setIsUnauthorized, () => cancelled);

    return () => {
      cancelled = true;
      jobStreamRegistry.dispose();
    };
  }, []);

  return { isHydrating, isUnauthorized, reload };
}
