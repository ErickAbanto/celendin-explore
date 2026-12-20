import type { NextFunction, Request, Response } from 'express';

interface AttemptBucket {
  count: number;
  resetAt: number;
}

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS_PER_WINDOW = 10;
const MAX_ENTRIES = 5000;

const buckets = new Map<string, AttemptBucket>();

export function clearAuthRateLimitBuckets(): void {
  buckets.clear();
}

export function authRateLimit(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const now = Date.now();
  const key = req.ip || 'unknown';
  const existing = buckets.get(key);

  if (existing && existing.resetAt > now) {
    if (existing.count >= MAX_ATTEMPTS_PER_WINDOW) {
      res.status(429).json({
        error:
          'Demasiados intentos de inicio de sesión. Espera unos minutos antes de reintentar.',
      });
      return;
    }
    existing.count += 1;
  } else {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
  }

  if (buckets.size > MAX_ENTRIES) {
    for (const [entryKey, bucket] of buckets.entries()) {
      if (bucket.resetAt <= now) {
        buckets.delete(entryKey);
      }
    }
  }

  next();
}
