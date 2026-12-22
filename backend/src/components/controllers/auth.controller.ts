import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import {
  clearAdminSessionCookie,
  type AuthenticatedAdminRequest,
} from '../middlewares/requireAdmin';
import * as authService from '../services/auth.service';
import { extractSessionTokenFromRequest } from '../utils/jwt';
import { changePasswordSchema, loginSchema } from '../validators/auth.validator';
import {
  forgotPassword,
  parseOrRespond400,
  resetPassword,
  verifyResetCode,
} from './authRecovery.controller';

export { forgotPassword, resetPassword, verifyResetCode };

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
    const data = parseOrRespond400(
      loginSchema,
      req.body,
      res,
      'Datos de acceso inválidos.'
    );
    if (!data) return;

    const result = await authService.loginAdmin({
      email: data.email,
      password: data.password,
      rememberMe: data.rememberMe,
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

    const data = parseOrRespond400(
      changePasswordSchema,
      req.body,
      res,
      'La nueva contraseña no cumple los requisitos.'
    );
    if (!data) return;

    await authService.changeAdminPassword({
      adminId: req.admin.id,
      currentPassword: data.currentPassword,
      newPassword: data.newPassword,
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
