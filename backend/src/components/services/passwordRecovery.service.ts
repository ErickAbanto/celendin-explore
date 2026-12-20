import crypto from 'crypto';
import type { AdminVerifyResetCodeResponseDTO } from '@shared/types';
import { env } from '../config/env';
import * as authRepo from '../repositories/auth.repository';
import { HttpError } from '../utils/httpError';
import { signPasswordResetJwt, verifyPasswordResetJwt } from '../utils/jwt';
import {
  generateSecureToken,
  hashPassword,
  hashWithBcrypt,
  sha256Hex,
  timingSafeEqualHex,
  verifyWithBcrypt,
} from '../utils/password';
import { sendAdminRecoveryCodeEmail } from './mailer.service';

const OTP_TTL_MS = 10 * 60 * 1000;
const RESET_TOKEN_TTL_MS = 10 * 60 * 1000;
const REQUEST_COOLDOWN_MS = 60 * 1000;
const MAX_CODE_ATTEMPTS = 5;

function assertAuthorizedRecoveryEmail(email: string): string {
  const normalized = email.trim().toLowerCase();
  if (normalized !== env.adminRecoveryEmail) {
    throw new HttpError(
      403,
      'Este correo no está autorizado para recuperar la contraseña de administrador.'
    );
  }
  return normalized;
}

export async function requestPasswordRecoveryCode(email: string): Promise<{
  ok: true;
  message: string;
}> {
  const authorizedEmail = assertAuthorizedRecoveryEmail(email);
  const admin = await authRepo.findAdminForPasswordRecovery(authorizedEmail);

  if (!admin || !admin.isActive || admin.role !== 'admin') {
    throw new HttpError(
      403,
      'No existe una cuenta administrativa activa asociada.'
    );
  }

  const lastRequestedAt = admin.passwordReset?.requestedAt;
  if (
    lastRequestedAt &&
    Date.now() - new Date(lastRequestedAt).getTime() < REQUEST_COOLDOWN_MS
  ) {
    throw new HttpError(
      429,
      'Ya enviamos un código recientemente. Espera 1 minuto antes de solicitar otro.'
    );
  }

  const otpCode = String(crypto.randomInt(100000, 1000000));
  const codeHash = await hashWithBcrypt(otpCode);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + OTP_TTL_MS);

  await authRepo.savePasswordResetCode(admin._id, codeHash, expiresAt, now);
  await sendAdminRecoveryCodeEmail(authorizedEmail, otpCode);

  return {
    ok: true,
    message: `Enviamos un código de 6 dígitos a ${authorizedEmail}. Vence en 10 minutos.`,
  };
}

export async function verifyPasswordRecoveryCode(
  email: string,
  code: string
): Promise<AdminVerifyResetCodeResponseDTO> {
  const authorizedEmail = assertAuthorizedRecoveryEmail(email);
  const admin = await authRepo.findAdminForPasswordRecovery(authorizedEmail);

  if (!admin || !admin.isActive || admin.role !== 'admin') {
    throw new HttpError(403, 'Acceso denegado.');
  }

  const reset = admin.passwordReset;
  if (
    !reset?.codeHash ||
    !reset.expiresAt ||
    new Date(reset.expiresAt).getTime() <= Date.now()
  ) {
    throw new HttpError(
      401,
      'El código ha expirado o no hay una solicitud activa. Solicita uno nuevo.'
    );
  }

  if ((reset.attempts || 0) >= MAX_CODE_ATTEMPTS) {
    await authRepo.recordFailedResetCodeAttempt(
      admin._id,
      MAX_CODE_ATTEMPTS,
      true
    );
    throw new HttpError(
      429,
      'Demasiados intentos fallidos. Solicita un nuevo código.'
    );
  }

  const valid = await verifyWithBcrypt(code.trim(), reset.codeHash);
  if (!valid) {
    const nextAttempts = (reset.attempts || 0) + 1;
    const exhausted = nextAttempts >= MAX_CODE_ATTEMPTS;
    await authRepo.recordFailedResetCodeAttempt(
      admin._id,
      nextAttempts,
      exhausted
    );
    if (exhausted) {
      throw new HttpError(
        429,
        'Demasiados intentos incorrectos. El código fue invalidado; solicita uno nuevo.'
      );
    }
    throw new HttpError(
      401,
      `Código incorrecto. Te quedan ${MAX_CODE_ATTEMPTS - nextAttempts} intentos.`
    );
  }

  const resetNonce = generateSecureToken(32);
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);

  await authRepo.issuePasswordResetTokenHash(
    admin._id,
    sha256Hex(resetNonce),
    expiresAt
  );

  const resetToken = signPasswordResetJwt(
    {
      sub: String(admin._id),
      email: authorizedEmail,
      jti: resetNonce,
    },
    RESET_TOKEN_TTL_MS
  );

  return {
    ok: true,
    resetToken,
    message: 'Código verificado correctamente. Crea tu nueva contraseña.',
  };
}

export async function resetAdminPasswordWithToken(input: {
  email: string;
  resetToken: string;
  newPassword: string;
}): Promise<{
  ok: true;
  loginEmail: string;
  message: string;
}> {
  const authorizedEmail = assertAuthorizedRecoveryEmail(input.email);
  const claims = verifyPasswordResetJwt(input.resetToken);
  if (!claims || claims.email !== authorizedEmail) {
    throw new HttpError(
      401,
      'La sesión de recuperación es inválida o ha expirado. Solicita un nuevo código.'
    );
  }

  const admin = await authRepo.findAdminByIdWithSecret(claims.sub);
  if (!admin || !admin.isActive || admin.role !== 'admin') {
    throw new HttpError(403, 'Cuenta administrativa no disponible.');
  }

  const reset = admin.passwordReset;
  if (
    !reset?.resetTokenHash ||
    !reset.expiresAt ||
    new Date(reset.expiresAt).getTime() <= Date.now()
  ) {
    throw new HttpError(
      401,
      'El permiso de cambio de contraseña expiró. Solicita un nuevo código.'
    );
  }

  const incomingHash = sha256Hex(claims.jti);
  if (!timingSafeEqualHex(incomingHash, reset.resetTokenHash)) {
    throw new HttpError(401, 'Token de recuperación inválido o ya utilizado.');
  }

  const newPasswordHash = await hashPassword(input.newPassword);
  await authRepo.updateAdminPasswordAndBumpVersion(admin._id, newPasswordHash);
  await authRepo.revokeAllSessionsForAdmin(admin._id);

  return {
    ok: true,
    loginEmail: admin.email,
    message: 'Contraseña actualizada con éxito. Ya puedes iniciar sesión.',
  };
}
