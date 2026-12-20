import type {
  AdminSessionStatusDTO,
  AdminSessionUserDTO,
  AdminStatsDTO,
} from '@shared/types';
import { env } from '../config/env';
import { HttpError } from '../utils/httpError';
import {
  generateSecureToken,
  hashPassword,
  sha256Hex,
  verifyPassword,
} from '../utils/password';
import { signAdminSessionJwt, verifyAdminSessionJwt } from '../utils/jwt';
import { bootstrapAdminSchema } from '../validators/auth.validator';
import * as authRepo from '../repositories/auth.repository';
import type { AdminUserDocument } from '../models/AdminUser';
import type { AdminSessionDocument } from '../models/AdminSession';
import {
  DirectoryItem,
  EmergencyNumber,
  HomeBanner,
  Place,
  TransportAgency,
} from '../models/allModels';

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

function toUserDTO(user: AdminUserDocument): AdminSessionUserDTO {
  return {
    id: String(user._id),
    email: user.email,
    role: user.role,
    twoFactorEnabled: user.twoFactor?.enabled === true,
  };
}

export type SessionVerificationResult =
  | {
      ok: true;
      user: AdminSessionUserDTO;
      session: AdminSessionDocument;
    }
  | {
      ok: false;
      status: 401 | 403;
      error: string;
    };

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
    const dummy = await getDummyHash();
    await verifyPassword(dummy, input.password);
    throw new HttpError(401, 'Credenciales inválidas.');
  }

  if (user.lockUntil && user.lockUntil.getTime() > Date.now()) {
    throw new HttpError(
      429,
      'Cuenta bloqueada temporalmente por demasiados intentos fallidos. Intenta en unos minutos.'
    );
  }

  if (!user.isActive || user.role !== 'admin') {
    const dummy = await getDummyHash();
    await verifyPassword(dummy, input.password);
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
    user: toUserDTO(user),
  };
}

export async function verifyAdminSessionDetailed(
  rawJwtToken: string | undefined
): Promise<SessionVerificationResult> {
  if (!rawJwtToken) {
    return { ok: false, status: 401, error: 'No autenticado. Inicia sesión.' };
  }

  const claims = verifyAdminSessionJwt(rawJwtToken);
  if (!claims) {
    return { ok: false, status: 401, error: 'Token JWT inválido o expirado.' };
  }

  const session = await authRepo.findSessionByHash(sha256Hex(claims.sid));
  if (
    !session ||
    session.revokedAt !== null ||
    session.expiresAt.getTime() <= Date.now() ||
    String(session.adminId) !== claims.sub
  ) {
    return { ok: false, status: 401, error: 'Sesión expirada o inválida.' };
  }

  const user = await authRepo.findAdminById(session.adminId);
  if (!user || !user.isActive) {
    return {
      ok: false,
      status: 403,
      error: 'Cuenta deshabilitada o inexistente.',
    };
  }
  if (user.role !== 'admin') {
    return {
      ok: false,
      status: 403,
      error: 'Acceso denegado. Se requiere rol de administrador.',
    };
  }
  if (
    user.tokenVersion !== session.tokenVersion ||
    user.tokenVersion !== claims.tv
  ) {
    return {
      ok: false,
      status: 401,
      error: 'Sesión revocada por cambio de credenciales.',
    };
  }

  return { ok: true, user: toUserDTO(user), session };
}

export async function getSessionStatus(
  rawJwtToken: string | undefined
): Promise<AdminSessionStatusDTO> {
  const verified = await verifyAdminSessionDetailed(rawJwtToken);
  if (!verified.ok) {
    return { authenticated: false, user: null };
  }

  const freshCsrfToken = generateSecureToken(32);
  await authRepo.updateSessionCsrfHash(
    verified.session._id,
    sha256Hex(freshCsrfToken)
  );

  return {
    authenticated: true,
    user: verified.user,
    csrfToken: freshCsrfToken,
    expiresAt: verified.session.expiresAt.toISOString(),
  };
}

export async function logoutAdmin(
  rawJwtToken: string | undefined
): Promise<void> {
  const claims = verifyAdminSessionJwt(rawJwtToken);
  if (!claims) return;
  await authRepo.revokeSessionByHash(sha256Hex(claims.sid));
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

export async function getAdminStats(): Promise<AdminStatsDTO> {
  const [
    places,
    directoryItems,
    bannersCount,
    emergenciesCount,
    transportCount,
  ] = await Promise.all([
    Place.find({}, { reviews: 1 }).lean<{ reviews?: unknown[] }[]>(),
    DirectoryItem.find({}, { reviews: 1 }).lean<{ reviews?: unknown[] }[]>(),
    HomeBanner.countDocuments(),
    EmergencyNumber.countDocuments(),
    TransportAgency.countDocuments(),
  ]);

  const countReviews = (items: { reviews?: unknown[] }[]) =>
    items.reduce((sum, item) => sum + (Array.isArray(item.reviews) ? item.reviews.length : 0), 0);

  return {
    placesCount: places.length,
    directoryCount: directoryItems.length,
    bannersCount,
    emergenciesCount,
    transportCount,
    totalReviews: countReviews(places) + countReviews(directoryItems),
  };
}

export async function bootstrapInitialAdminFromEnv(): Promise<void> {
  const email = env.adminBootstrapEmail;
  const password = env.adminBootstrapPassword;
  if (!email || !password) return;

  if ((await authRepo.countAdmins()) > 0) return;

  const parsed = bootstrapAdminSchema.safeParse({ email, password });
  if (!parsed.success) {
    console.warn(
      'ADMIN_EMAIL/ADMIN_PASSWORD no cumplen los requisitos de seguridad; no se creó el admin inicial.'
    );
    return;
  }

  const passwordHash = await hashPassword(parsed.data.password);
  await authRepo.createAdminUser({
    email: parsed.data.email,
    passwordHash,
  });
  console.log(`Administrador inicial creado desde entorno: ${parsed.data.email}`);
}
