import type {
  AdminSessionStatusDTO,
  AdminSessionUserDTO,
} from '@shared/types';
import type { AdminSessionDocument } from '../models/AdminSession';
import type { AdminUserDocument } from '../models/AdminUser';
import * as authRepo from '../repositories/auth.repository';
import { verifyAdminSessionJwt } from '../utils/jwt';
import { generateSecureToken, sha256Hex } from '../utils/password';

export function toAdminUserDTO(user: AdminUserDocument): AdminSessionUserDTO {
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

  return { ok: true, user: toAdminUserDTO(user), session };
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
