import type { NextFunction, Request, Response } from 'express';
import { LIMITS } from '../constants/limits';

const recentRequestsByIp = new Map<string, number>();

export function isRateLimited(ip: string | undefined, targetKey: string): boolean {
  const now = Date.now();
  const key = `${ip ?? 'unknown'}:${targetKey}`;
  const last = recentRequestsByIp.get(key) ?? 0;
  if (now - last < LIMITS.REVIEW_COOLDOWN_MS) {
    return true;
  }
  recentRequestsByIp.set(key, now);
  if (recentRequestsByIp.size > LIMITS.RATE_LIMIT_MAX_ENTRIES) {
    for (const [k, ts] of recentRequestsByIp.entries()) {
      if (now - ts >= LIMITS.REVIEW_COOLDOWN_MS) {
        recentRequestsByIp.delete(k);
      }
    }
  }
  return false;
}

export function rateLimit(
  keyBuilder: string | ((req: Request) => string),
  message: string
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const targetKey =
      typeof keyBuilder === 'function' ? keyBuilder(req) : String(keyBuilder);
    if (isRateLimited(req.ip, targetKey)) {
      res.status(429).json({ error: message });
      return;
    }
    next();
  };
}
