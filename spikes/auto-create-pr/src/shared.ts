// PR 2 throwaway — delete spikes/auto-create-pr after PR 6 lands.

import { execSync } from 'node:child_process';

export const REPO_URL = 'https://github.com/lgonzalezrouco/agents-kanban';
export const REPO_SLUG = 'lgonzalezrouco/agents-kanban';
export const STARTING_REF = 'main';
export const MODEL_ID = 'composer-2';

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === '') {
    console.error(`Missing required env var: ${name}`);
    console.error(`Usage: ${name}=... pnpm spike:<name>`);
    process.exit(1);
  }
  return value;
}

export function ts(): string {
  return new Date().toISOString();
}

export function logEvent(event: unknown): void {
  // The SDK event shape varies; print the type plus the raw object for full fidelity.
  const evType =
    typeof event === 'object' && event !== null && 'type' in event
      ? String((event as { type: unknown }).type)
      : 'unknown';
  console.log(`[${ts()}] event.type=${evType}`, JSON.stringify(event));
}

export function header(title: string): void {
  console.log(`\n=== ${title} ===`);
}

export type PrSummary = {
  number: number;
  headRefName: string;
  title: string;
  url: string;
};

export function listOpenPrs(): PrSummary[] {
  try {
    const out = execSync(
      `gh pr list --repo ${REPO_SLUG} --state open --json number,headRefName,title,url`,
      { encoding: 'utf8' },
    );
    return JSON.parse(out) as PrSummary[];
  } catch (err) {
    console.error('gh pr list failed:', err instanceof Error ? err.message : err);
    return [];
  }
}

export function printPrs(prs: PrSummary[]): void {
  if (prs.length === 0) {
    console.log('(no open PRs)');
    return;
  }
  for (const pr of prs) {
    console.log(`#${pr.number} ${pr.headRefName} — ${pr.title} — ${pr.url}`);
  }
}

export function printCleanupBlock(prs: PrSummary[]): void {
  header('Cleanup');
  if (prs.length === 0) {
    console.log('No PRs to close.');
    return;
  }
  console.log('Branches/PRs created during this run:');
  printPrs(prs);
  console.log('\nClose with:');
  for (const pr of prs) {
    console.log(`  gh pr close ${pr.number} --delete-branch --repo ${REPO_SLUG}`);
  }
}
