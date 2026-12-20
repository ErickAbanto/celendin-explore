import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import {
  clearAdminSessionCookie,
  type AuthenticatedAdminRequest,
} from '../middlewares/requireAdmin';
import * as authService from '../services/auth.service';
import * as passwordRecoveryService from '../services/passwordRecovery.service';
import { extractSessionTokenFromRequest } from '../utils/jwt';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  verifyResetCodeSchema,
} from '../validators/auth.validator';

function setAdminSessionCookie(
  res: Response,
  sessionJwt: string,
  maxAgeMs: number = env.sessionTtlMs
): void {
  res.cookie(env.adminCookieName, sessionJwt, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.cookieSameSite,
    maxAge: maxAgeMs,
    path: '/',
  });
}

export async function login(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Datos de acceso inválidos.',
      });
      return;
    }

    const result = await authService.loginAdmin({
      email: parsed.data.email,
      password: parsed.data.password,
      rememberMe: parsed.data.rememberMe,
      ipAddress: req.ip ?? '',
      userAgent: req.get('user-agent') ?? '',
    });

    setAdminSessionCookie(res, result.sessionJwt, result.ttlMs);
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      authenticated: true,
      user: result.user,
      csrfToken: result.csrfToken,
      expiresAt: result.expiresAt,
    });
  } catch (err) {
    next(err);
  }
}

export async function getSession(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rawToken = extractSessionTokenFromRequest(req);
    const status = await authService.getSessionStatus(rawToken);
    if (!status.authenticated && rawToken) {
      clearAdminSessionCookie(res);
    }
    res.setHeader('Cache-Control', 'no-store');
    res.json(status);
  } catch (err) {
    next(err);
  }
}

export async function logout(
  req: AuthenticatedAdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rawToken = extractSessionTokenFromRequest(req);
    await authService.logoutAdmin(rawToken);
    clearAdminSessionCookie(res);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(
  req: AuthenticatedAdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.admin) {
      res.status(401).json({ error: 'No autenticado.' });
      return;
    }

    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error:
          parsed.error.issues[0]?.message ||
          'La nueva contraseña no cumple los requisitos.',
      });
      return;
    }

    await authService.changeAdminPassword({
      adminId: req.admin.id,
      currentPassword: parsed.data.currentPassword,
      newPassword: parsed.data.newPassword,
    });

    clearAdminSessionCookie(res);
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      message: 'Contraseña actualizada. Inicia sesión nuevamente.',
    });
  } catch (err) {
    next(err);
  }
}

export async function forgotPassword(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = forgotPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Correo inválido.',
      });
      return;
    }

    const result = await passwordRecoveryService.requestPasswordRecoveryCode(
      parsed.data.email
    );
    res.setHeader('Cache-Control', 'no-store');
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function verifyResetCode(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = verifyResetCodeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Datos de verificación inválidos.',
      });
      return;
    }

    const result = await passwordRecoveryService.verifyPasswordRecoveryCode(
      parsed.data.email,
      parsed.data.code
    );
    res.setHeader('Cache-Control', 'no-store');
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function resetPassword(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = resetPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error:
          parsed.error.issues[0]?.message ||
          'La nueva contraseña no cumple los requisitos.',
      });
      return;
    }

    const result = await passwordRecoveryService.resetAdminPasswordWithToken(
      parsed.data
    );
    clearAdminSessionCookie(res);
    res.setHeader('Cache-Control', 'no-store');
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function getStats(
  _req: AuthenticatedAdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const stats = await authService.getAdminStats();
    res.setHeader('Cache-Control', 'no-store');
    res.json(stats);
  } catch (err) {
    next(err);
  }
}
