import type { NextFunction, Request, Response } from 'express';

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizeValue(value: unknown, depth = 0): unknown {
  if (depth > 12 || value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item, depth + 1));
  }
  if (typeof value === 'object') {
    const cleanObj: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (
        FORBIDDEN_KEYS.has(key) ||
        key.startsWith('$') ||
        key.includes('.')
      ) {
        continue;
      }
      cleanObj[key] = sanitizeValue(val, depth + 1);
    }
    return cleanObj;
  }
  return value;
}

/**
 * Sanea recursivamente body, query y params contra inyección NoSQL ($gt, $ne, $where)
 * y contaminación de prototipos (__proto__, constructor, prototype).
 */
export function sanitizeRequest(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  if (req.params && typeof req.params === 'object') {
    for (const key of Object.keys(req.params)) {
      const val = req.params[key];
      if (typeof val === 'string') {
        req.params[key] = val.replace(/\0/g, '').trim();
      }
    }
  }
  if (req.query && typeof req.query === 'object') {
    const sanitizedQuery = sanitizeValue(req.query) as Record<string, unknown>;
    for (const key of Object.keys(req.query)) {
      delete (req.query as Record<string, unknown>)[key];
    }
    Object.assign(req.query, sanitizedQuery);
  }
  next();
}
