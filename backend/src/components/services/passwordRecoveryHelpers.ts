import { env } from '../config/env';
import type { AdminUserDocument } from '../models/AdminUser';
import * as authRepo from '../repositories/auth.repository';
import { HttpError } from '../utils/httpError';

export const OTP_TTL_MS = 10 * 60 * 1000;
export const RESET_TOKEN_TTL_MS = 10 * 60 * 1000;
export const REQUEST_COOLDOWN_MS = 60 * 1000;
export const MAX_CODE_ATTEMPTS = 5;

export function assertAuthorizedRecoveryEmail(email: string): string {
  const normalized = email.trim().toLowerCase();
  if (normalized !== env.adminRecoveryEmail) {
    throw new HttpError(
      403,
      'Este correo no está autorizado para recuperar la contraseña de administrador.'
    );
  }
  return normalized;
}

export async function loadActiveRecoveryAdmin(
  email: string,
  deniedMessage = 'Acceso denegado.'
): Promise<{ authorizedEmail: string; admin: AdminUserDocument }> {
  const authorizedEmail = assertAuthorizedRecoveryEmail(email);
  const admin = await authRepo.findAdminForPasswordRecovery(authorizedEmail);
  if (!admin || !admin.isActive || admin.role !== 'admin') {
    throw new HttpError(403, deniedMessage);
  }
  return { authorizedEmail, admin };
}
