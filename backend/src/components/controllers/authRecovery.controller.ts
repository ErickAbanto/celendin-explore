import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';
import { clearAdminSessionCookie } from '../middlewares/requireAdmin';
import * as passwordRecoveryService from '../services/passwordRecovery.service';
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyResetCodeSchema,
} from '../validators/auth.validator';

export function parseOrRespond400<T>(
  schema: ZodType<T>,
  body: unknown,
  res: Response,
  fallbackMessage: string
): T | null {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || fallbackMessage,
    });
    return null;
  }
  return parsed.data;
}

export async function forgotPassword(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = parseOrRespond400(
      forgotPasswordSchema,
      req.body,
      res,
      'Correo inválido.'
    );
    if (!data) return;

    const result = await passwordRecoveryService.requestPasswordRecoveryCode(
      data.email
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
    const data = parseOrRespond400(
      verifyResetCodeSchema,
      req.body,
      res,
      'Datos de verificación inválidos.'
    );
    if (!data) return;

    const result = await passwordRecoveryService.verifyPasswordRecoveryCode(
      data.email,
      data.code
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
    const data = parseOrRespond400(
      resetPasswordSchema,
      req.body,
      res,
      'La nueva contraseña no cumple los requisitos.'
    );
    if (!data) return;

    const result = await passwordRecoveryService.resetAdminPasswordWithToken(
      data
    );
    clearAdminSessionCookie(res);
    res.setHeader('Cache-Control', 'no-store');
    res.json(result);
  } catch (err) {
    next(err);
  }
}
