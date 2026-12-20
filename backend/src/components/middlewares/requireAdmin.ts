import type { NextFunction, Request, Response } from 'express';
import type { AdminSessionUserDTO } from '@shared/types';
import { env } from '../config/env';
import * as authService from '../services/auth.service';
import { extractSessionTokenFromRequest } from '../utils/jwt';
import { sha256Hex, timingSafeEqualHex } from '../utils/password';

export interface AuthenticatedAdminRequest extends Request {
  admin?: AdminSessionUserDTO & { sessionId: string };
}

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function clearAdminSessionCookie(res: Response): void {
  res.clearCookie(env.adminCookieName, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.cookieSameSite,
    path: '/',
  });
}

export async function requireAdmin(
  req: AuthenticatedAdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rawToken = extractSessionTokenFromRequest(req);
    const verified = await authService.verifyAdminSessionDetailed(rawToken);

    if (!verified.ok) {
      if (rawToken) clearAdminSessionCookie(res);
      res.status(verified.status).json({ error: verified.error });
      return;
    }

    if (MUTATING_METHODS.has(req.method.toUpperCase())) {
      const csrfHeader = req.get('x-csrf-token') ?? '';
      const csrfHeaderHash = csrfHeader ? sha256Hex(csrfHeader) : '';
      if (!timingSafeEqualHex(csrfHeaderHash, verified.session.csrfTokenHash)) {
        res.status(403).json({ error: 'Token CSRF inválido o ausente.' });
        return;
      }
    }

    req.admin = {
      ...verified.user,
      sessionId: String(verified.session._id),
    };

    next();
  } catch (err) {
    next(err);
  }
}
