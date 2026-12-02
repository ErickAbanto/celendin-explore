import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../utils/httpError';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof HttpError) {
    res.status(err.status).json({
      error: err.message,
      ...err.extra,
    });
    return;
  }

  const message =
    err instanceof Error ? err.message : 'Error interno del servidor';
  res.status(500).json({ error: message });
}
