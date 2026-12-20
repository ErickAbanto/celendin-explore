import type { Request } from 'express';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import type { AdminRole } from '@shared/types';
import { env } from '../config/env';

const JWT_ISSUER = 'celendin-explore-api';
const JWT_AUDIENCE = 'celendin-explore-admin';
const JWT_RESET_AUDIENCE = 'celendin-explore-password-reset';

export interface AdminJwtClaims {
  sid: string;
  sub: string;
  role: AdminRole;
  tv: number;
}

export interface PasswordResetJwtClaims {
  sub: string;
  email: string;
  jti: string;
  purpose: 'password_reset';
}

export function signAdminSessionJwt(
  claims: AdminJwtClaims,
  ttlMs: number
): string {
  const expiresInSeconds = Math.max(1, Math.floor(ttlMs / 1000));
  return jwt.sign(
    {
      sid: claims.sid,
      sub: claims.sub,
      role: claims.role,
      tv: claims.tv,
    },
    env.sessionSecret,
    {
      algorithm: 'HS256',
      expiresIn: expiresInSeconds,
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    }
  );
}

export function verifyAdminSessionJwt(
  token: string | undefined
): AdminJwtClaims | null {
  if (!token || typeof token !== 'string' || token.length < 32) {
    return null;
  }
  try {
    const decoded = jwt.verify(token, env.sessionSecret, {
      algorithms: ['HS256'],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });
    if (!decoded || typeof decoded !== 'object') return null;

    const payload = decoded as JwtPayload & Partial<AdminJwtClaims>;
    if (
      typeof payload.sid !== 'string' ||
      payload.sid.length < 32 ||
      typeof payload.sub !== 'string' ||
      !payload.sub ||
      payload.role !== 'admin' ||
      typeof payload.tv !== 'number'
    ) {
      return null;
    }

    return {
      sid: payload.sid,
      sub: payload.sub,
      role: payload.role,
      tv: payload.tv,
    };
  } catch {
    return null;
  }
}

export function signPasswordResetJwt(
  claims: Omit<PasswordResetJwtClaims, 'purpose'>,
  ttlMs: number
): string {
  const expiresInSeconds = Math.max(1, Math.floor(ttlMs / 1000));
  return jwt.sign(
    {
      sub: claims.sub,
      email: claims.email,
      jti: claims.jti,
      purpose: 'password_reset',
    },
    env.sessionSecret,
    {
      algorithm: 'HS256',
      expiresIn: expiresInSeconds,
      issuer: JWT_ISSUER,
      audience: JWT_RESET_AUDIENCE,
    }
  );
}

export function verifyPasswordResetJwt(
  token: string | undefined
): PasswordResetJwtClaims | null {
  if (!token || typeof token !== 'string' || token.length < 32) {
    return null;
  }
  try {
    const decoded = jwt.verify(token, env.sessionSecret, {
      algorithms: ['HS256'],
      issuer: JWT_ISSUER,
      audience: JWT_RESET_AUDIENCE,
    });
    if (!decoded || typeof decoded !== 'object') return null;

    const payload = decoded as JwtPayload & Partial<PasswordResetJwtClaims>;
    if (
      payload.purpose !== 'password_reset' ||
      typeof payload.sub !== 'string' ||
      !payload.sub ||
      typeof payload.email !== 'string' ||
      !payload.email ||
      typeof payload.jti !== 'string' ||
      payload.jti.length < 32
    ) {
      return null;
    }

    return {
      sub: payload.sub,
      email: payload.email,
      jti: payload.jti,
      purpose: 'password_reset',
    };
  } catch {
    return null;
  }
}

export function extractSessionTokenFromRequest(
  req: Request
): string | undefined {
  const cookies = (req.cookies ?? {}) as Record<string, string | undefined>;
  const cookieToken = cookies[env.adminCookieName];
  if (cookieToken && typeof cookieToken === 'string') {
    return cookieToken;
  }

  const authHeader = req.get('authorization');
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }

  return undefined;
}
