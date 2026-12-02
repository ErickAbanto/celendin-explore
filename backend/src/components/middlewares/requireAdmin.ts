import type { NextFunction, Request, Response } from 'express';
import type { AdminSessionUserDTO } from '@shared/types';
import { env } from '../config/env';
import * as authRepo from '../repositories/auth.repository';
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
    const cookies = (req.cookies ?? {}) as Record<string, string | undefined>;
    const rawToken = cookies[env.adminCookieName];

    if (!rawToken || rawToken.length < 32) {
      res.status(401).json({ error: 'No autenticado. Inicia sesión.' });
      return;
    }

    const session = await authRepo.findSessionByHash(sha256Hex(rawToken));
    if (!session || session.revokedAt !== null || session.expiresAt.getTime() <= Date.now()) {
      clearAdminSessionCookie(res);
      res.status(401).json({ error: 'Sesión expirada o inválida.' });
      return;
    }

    const user = await authRepo.findAdminById(session.adminId);
    if (!user || !user.isActive) {
      clearAdminSessionCookie(res);
      res.status(403).json({ error: 'Cuenta deshabilitada o inexistente.' });
      return;
    }

    if (user.role !== 'admin') {
      res.status(403).json({
        error: 'Acceso denegado. Se requiere rol de administrador.',
      });
      return;
    }

    if (user.tokenVersion !== session.tokenVersion) {
      clearAdminSessionCookie(res);
      res.status(401).json({
        error: 'Sesión revocada por cambio de credenciales.',
      });
      return;
    }

    if (MUTATING_METHODS.has(req.method.toUpperCase())) {
      const csrfHeader = req.get('x-csrf-token') ?? '';
      const csrfHeaderHash = csrfHeader ? sha256Hex(csrfHeader) : '';
      if (!timingSafeEqualHex(csrfHeaderHash, session.csrfTokenHash)) {
        res.status(403).json({ error: 'Token CSRF inválido o ausente.' });
        return;
      }
    }

    req.admin = {
      id: String(user._id),
      email: user.email,
      role: user.role,
      twoFactorEnabled: user.twoFactor?.enabled === true,
      sessionId: String(session._id),
    };

    next();
  } catch (err) {
    next(err);
  }
}
