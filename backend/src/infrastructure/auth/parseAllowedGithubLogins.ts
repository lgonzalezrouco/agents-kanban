export function parseAllowedGithubLogins(raw: string): readonly string[] {
  return raw
    .split(',')
    .map((login) => login.trim().toLowerCase())
    .filter((login) => login.length > 0);
}

export function isGithubLoginAllowed(login: string, allowed: readonly string[]): boolean {
  return allowed.includes(login.trim().toLowerCase());
}
