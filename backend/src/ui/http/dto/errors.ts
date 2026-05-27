export interface ErrorEnvelope {
  error: { code: string; message: string; details?: unknown[] };
}

export function notFound(message = 'Not found'): ErrorEnvelope {
  return { error: { code: 'not_found', message } };
}

export function conflict(code: string, message: string): ErrorEnvelope {
  return { error: { code, message } };
}

export function badRequest(message: string, details?: unknown[]): ErrorEnvelope {
  return { error: { code: 'validation', message, ...(details ? { details } : {}) } };
}

export function domainError(message: string): ErrorEnvelope {
  return { error: { code: 'domain', message } };
}

export function internalError(): ErrorEnvelope {
  return { error: { code: 'internal', message: 'An unexpected error occurred' } };
}
