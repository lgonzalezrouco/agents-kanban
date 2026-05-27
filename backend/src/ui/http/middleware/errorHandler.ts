import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { DomainError } from '@/model/error/DomainError.js';
import { badRequest, domainError, internalError } from '@/ui/http/dto/errors.js';

// Minimal logger interface — satisfied by infrastructure/logging/Logger
export interface ErrorHandlerLogger {
  error(fields: Record<string, unknown>, msg: string): void;
}

export function createErrorHandler(logger: ErrorHandlerLogger): ErrorRequestHandler {
  return (err, _req, res, _next) => {
    if (err instanceof ZodError) {
      res.status(400).json(badRequest('Validation failed', err.issues));
      return;
    }
    if (err instanceof DomainError) {
      res.status(400).json(domainError(err.message));
      return;
    }
    logger.error({ cause: err }, 'Unhandled error in request handler');
    res.status(500).json(internalError());
  };
}
