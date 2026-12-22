import type { AdminSessionUserDTO } from '@shared/types';
import { env } from '../config/env';
import * as authRepo from '../repositories/auth.repository';
import { HttpError } from '../utils/httpError';
import { signAdminSessionJwt } from '../utils/jwt';
import {
  generateSecureToken,
  hashPassword,
  sha256Hex,
  verifyPassword,
} from '../utils/password';
import {
  getSessionStatus,
  logoutAdmin,
  toAdminUserDTO,
  verifyAdminSessionDetailed,
  type SessionVerificationResult,
} from './adminSession.service';
import {
  bootstrapInitialAdminFromEnv,
  getAdminStats,
} from './adminStats.service';

export {
  bootstrapInitialAdminFromEnv,
  getAdminStats,
  getSessionStatus,
  logoutAdmin,
  verifyAdminSessionDetailed,
  type SessionVerificationResult,
};

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;
const REMEMBER_ME_TTL_MS = 7 * 24 * 60 * 60 * 1000;

let dummyHashPromise: Promise<string> | null = null;
function getDummyHash(): Promise<string> {
  if (!dummyHashPromise) {
    dummyHashPromise = hashPassword('CelendinDummyPassword#2026!');
  }
  return dummyHashPromise;
}

export async function loginAdmin(input: {
  email: string;
  password: string;
  rememberMe?: boolean;
  ipAddress: string;
  userAgent: string;
}): Promise<{
  sessionJwt: string;
  csrfToken: string;
  expiresAt: string;
  ttlMs: number;
  user: AdminSessionUserDTO;
}> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const user = await authRepo.findAdminByEmailWithSecret(normalizedEmail);

  if (!user) {
    await verifyPassword(await getDummyHash(), input.password);
    throw new HttpError(401, 'Credenciales inválidas.');
  }

  if (user.lockUntil && user.lockUntil.getTime() > Date.now()) {
    throw new HttpError(
      429,
      'Cuenta bloqueada temporalmente por demasiados intentos fallidos. Intenta en unos minutos.'
    );
  }

  if (!user.isActive || user.role !== 'admin') {
    await verifyPassword(await getDummyHash(), input.password);
    throw new HttpError(403, 'Cuenta administrativa inactiva o sin permisos.');
  }

  const passwordValid = await verifyPassword(user.passwordHash, input.password);
  if (!passwordValid) {
    const nextAttempts = (user.failedLoginAttempts || 0) + 1;
    const lockUntil =
      nextAttempts >= MAX_FAILED_ATTEMPTS
        ? new Date(Date.now() + LOCK_DURATION_MS)
        : null;
    await authRepo.recordFailedLogin(
      user._id,
      lockUntil ? 0 : nextAttempts,
      lockUntil
    );
    if (lockUntil) {
      throw new HttpError(
        429,
        'Demasiados intentos fallidos. Cuenta bloqueada temporalmente por 15 minutos.'
      );
    }
    throw new HttpError(401, 'Credenciales inválidas.');
  }

  await authRepo.recordSuccessfulLogin(user._id);

  const rawSessionToken = generateSecureToken(32);
  const csrfToken = generateSecureToken(32);
  const ttlMs = input.rememberMe ? REMEMBER_ME_TTL_MS : env.sessionTtlMs;
  const expiresAtDate = new Date(Date.now() + ttlMs);

  await authRepo.createSession({
    sessionIdHash: sha256Hex(rawSessionToken),
    csrfTokenHash: sha256Hex(csrfToken),
    adminId: user._id,
    tokenVersion: user.tokenVersion,
    ipAddress: input.ipAddress.slice(0, 100),
    userAgent: input.userAgent.slice(0, 255),
    expiresAt: expiresAtDate,
  });

  const sessionJwt = signAdminSessionJwt(
    {
      sid: rawSessionToken,
      sub: String(user._id),
      role: user.role,
      tv: user.tokenVersion,
    },
    ttlMs
  );

  return {
    sessionJwt,
    csrfToken,
    expiresAt: expiresAtDate.toISOString(),
    ttlMs,
    user: toAdminUserDTO(user),
  };
}

export async function changeAdminPassword(input: {
  adminId: string;
  currentPassword: string;
  newPassword: string;
}): Promise<void> {
  const user = await authRepo.findAdminByIdWithSecret(input.adminId);
  if (!user || !user.isActive || user.role !== 'admin') {
    throw new HttpError(403, 'Acceso denegado.');
  }

  const isCurrentValid = await verifyPassword(
    user.passwordHash,
    input.currentPassword
  );
  if (!isCurrentValid) {
    throw new HttpError(401, 'La contraseña actual es incorrecta.');
  }

  const newHash = await hashPassword(input.newPassword);
  await authRepo.updateAdminPasswordAndBumpVersion(user._id, newHash);
  await authRepo.revokeAllSessionsForAdmin(user._id);
}
