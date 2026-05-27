function hasHttpStatus(value: object): value is { status: unknown } {
  return 'status' in value;
}

export function isUnauthorizedError(err: unknown): boolean {
  if (typeof err !== 'object' || err === null || !hasHttpStatus(err)) {
    return false;
  }
  return err.status === 401;
}
