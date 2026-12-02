import assert from 'node:assert/strict';
import http from 'node:http';
import { Types } from 'mongoose';
import { createApp } from '../../../app';
import { hashPassword } from '../utils/password';
import type { AdminUserDocument } from '../models/AdminUser';
import type { AdminSessionDocument } from '../models/AdminSession';
import {
  AdminSession,
  AdminUser,
  DirectoryItem,
  EmergencyNumber,
  HomeBanner,
  Place,
  TransportAgency,
} from '../models/allModels';

async function run(): Promise<void> {
  const adminId = new Types.ObjectId();
  const nonAdminId = new Types.ObjectId();
  const initialPassword = 'AdminCelendin#2026!Secure';
  const passwordHash = await hashPassword(initialPassword);

  const users = new Map<string, AdminUserDocument>();
  users.set(String(adminId), {
    _id: adminId,
    email: 'admin@celendin.pe',
    passwordHash,
    role: 'admin',
    isActive: true,
    tokenVersion: 1,
    failedLoginAttempts: 0,
    lockUntil: null,
    lastLoginAt: null,
    twoFactor: { enabled: false, method: null, secretEncrypted: null },
  });
  users.set(String(nonAdminId), {
    _id: nonAdminId,
    email: 'viewer@celendin.pe',
    passwordHash,
    role: 'viewer' as unknown as 'admin',
    isActive: true,
    tokenVersion: 1,
    failedLoginAttempts: 0,
    lockUntil: null,
    lastLoginAt: null,
    twoFactor: { enabled: false, method: null, secretEncrypted: null },
  });

  const sessions = new Map<string, AdminSessionDocument>();

  const wrapQuery = <T>(value: T) => ({
    select: () => wrapQuery(value),
    lean: async () => value,
  });

  // Stubs de modelos Mongoose en memoria para pruebas HTTP reales sin tocar MongoDB
  const userModel = AdminUser as unknown as Record<string, unknown>;
  userModel.findOne = (query: { email?: string }) => {
    const targetEmail = (query.email || '').trim().toLowerCase();
    for (const u of users.values()) {
      if (u.email === targetEmail) return wrapQuery({ ...u });
    }
    return wrapQuery(null);
  };
  userModel.findById = (id: string | Types.ObjectId) => {
    const u = users.get(String(id));
    return wrapQuery(u ? { ...u } : null);
  };
  userModel.updateOne = async (
    filter: { _id?: Types.ObjectId },
    update: {
      $set?: Partial<AdminUserDocument>;
      $inc?: { tokenVersion?: number };
    }
  ) => {
    const u = users.get(String(filter._id));
    if (u) {
      if (update.$set) Object.assign(u, update.$set);
      if (update.$inc?.tokenVersion) u.tokenVersion += update.$inc.tokenVersion;
    }
    return { acknowledged: true };
  };

  const sessionModel = AdminSession as unknown as Record<string, unknown>;
  sessionModel.create = async (data: Omit<AdminSessionDocument, '_id'>) => {
    const doc: AdminSessionDocument = {
      _id: new Types.ObjectId(),
      ...data,
      revokedAt: data.revokedAt ?? null,
    };
    sessions.set(doc.sessionIdHash, doc);
    return { toObject: () => ({ ...doc }) };
  };
  sessionModel.findOne = (query: { sessionIdHash?: string }) => {
    const s = query.sessionIdHash ? sessions.get(query.sessionIdHash) : null;
    return wrapQuery(s ? { ...s } : null);
  };
  sessionModel.updateOne = async (
    filter: { _id?: Types.ObjectId; sessionIdHash?: string; revokedAt?: null },
    update: { $set?: Partial<AdminSessionDocument> }
  ) => {
    for (const s of sessions.values()) {
      const matchId = filter._id ? String(s._id) === String(filter._id) : true;
      const matchHash = filter.sessionIdHash
        ? s.sessionIdHash === filter.sessionIdHash
        : true;
      const matchRevoked =
        'revokedAt' in filter ? s.revokedAt === filter.revokedAt : true;
      if (matchId && matchHash && matchRevoked && update.$set) {
        Object.assign(s, update.$set);
      }
    }
    return { acknowledged: true };
  };
  sessionModel.updateMany = async (
    filter: { adminId?: Types.ObjectId; revokedAt?: null },
    update: { $set?: Partial<AdminSessionDocument> }
  ) => {
    for (const s of sessions.values()) {
      const matchAdmin = filter.adminId
        ? String(s.adminId) === String(filter.adminId)
        : true;
      const matchRevoked =
        'revokedAt' in filter ? s.revokedAt === filter.revokedAt : true;
      if (matchAdmin && matchRevoked && update.$set) {
        Object.assign(s, update.$set);
      }
    }
    return { acknowledged: true };
  };

  (Place as unknown as Record<string, unknown>).find = () => ({
    lean: async () => [{ reviews: [{}, {}] }],
  });
  (DirectoryItem as unknown as Record<string, unknown>).find = () => ({
    lean: async () => [{ reviews: [{}] }],
  });
  (HomeBanner as unknown as Record<string, unknown>).countDocuments = async () => 2;
  (EmergencyNumber as unknown as Record<string, unknown>).countDocuments = async () => 4;
  (TransportAgency as unknown as Record<string, unknown>).countDocuments = async () => 3;

  const app = createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  assert(addr && typeof addr !== 'string');
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    // 1. Visitante no autenticado no puede acceder ni mutar rutas administrativas
    const guestStats = await fetch(`${baseUrl}/api/admin/stats`);
    assert.equal(guestStats.status, 401);

    for (const target of [
      { method: 'POST', path: '/api/places' },
      { method: 'PUT', path: '/api/places/plaza' },
      { method: 'DELETE', path: '/api/places/plaza' },
      { method: 'POST', path: '/api/directory' },
      { method: 'POST', path: '/api/banners' },
      { method: 'POST', path: '/api/emergencies' },
      { method: 'POST', path: '/api/transport' },
    ]) {
      const res = await fetch(`${baseUrl}${target.path}`, {
        method: target.method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      assert.equal(
        res.status,
        401,
        `Se esperaba 401 para visitante en ${target.method} ${target.path}`
      );
    }

    // 2. Usuario no-admin no puede iniciar sesión ni usar APIs administrativas (403)
    const nonAdminLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'viewer@celendin.pe',
        password: initialPassword,
      }),
    });
    assert.equal(nonAdminLogin.status, 403);

    // 3. No revelar si la cuenta existe (error genérico 401)
    const unknownEmailRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'noexiste@celendin.pe',
        password: initialPassword,
      }),
    });
    assert.equal(unknownEmailRes.status, 401);
    const unknownEmailJson = (await unknownEmailRes.json()) as { error: string };
    assert.equal(unknownEmailJson.error, 'Credenciales inválidas.');

    // 4. Administrador autorizado inicia sesión correctamente con cookie HttpOnly + CSRF
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@celendin.pe',
        password: initialPassword,
      }),
    });
    assert.equal(loginRes.status, 200);
    const setCookieHeader = loginRes.headers.get('set-cookie') || '';
    assert.match(setCookieHeader, /admin_session=/);
    assert.match(setCookieHeader, /HttpOnly/i);
    const cookiePair = setCookieHeader.split(';')[0];
    const loginBody = (await loginRes.json()) as {
      authenticated: boolean;
      csrfToken: string;
      user: { role: string };
    };
    assert.equal(loginBody.authenticated, true);
    assert.equal(loginBody.user.role, 'admin');
    assert.ok(loginBody.csrfToken.length >= 32);

    // 5. Administrador autenticado puede consultar /api/admin/stats
    const adminStatsRes = await fetch(`${baseUrl}/api/admin/stats`, {
      headers: { Cookie: cookiePair },
    });
    assert.equal(adminStatsRes.status, 200);
    const statsJson = (await adminStatsRes.json()) as { totalReviews: number };
    assert.equal(statsJson.totalReviews, 3);

    // 6. Mutación sin X-CSRF-Token es rechazada (403 CSRF)
    const noCsrfRes = await fetch(`${baseUrl}/api/places`, {
      method: 'POST',
      headers: {
        Cookie: cookiePair,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ nombre: 'Prueba' }),
    });
    assert.equal(noCsrfRes.status, 403);

    // 7. Sesión expirada deja de permitir acceso (401)
    for (const s of sessions.values()) {
      s.expiresAt = new Date(Date.now() - 1000);
    }
    const expiredRes = await fetch(`${baseUrl}/api/admin/stats`, {
      headers: { Cookie: cookiePair },
    });
    assert.equal(expiredRes.status, 401);
    for (const s of sessions.values()) {
      s.expiresAt = new Date(Date.now() + 3600_000);
    }

    // 8. Cerrar sesión invalida la cookie inmediatamente
    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: {
        Cookie: cookiePair,
        'X-CSRF-Token': loginBody.csrfToken,
      },
    });
    assert.equal(logoutRes.status, 200);
    const afterLogoutRes = await fetch(`${baseUrl}/api/admin/stats`, {
      headers: { Cookie: cookiePair },
    });
    assert.equal(afterLogoutRes.status, 401);

    // 9. Cambio de contraseña revoca sesiones activas
    const login2 = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@celendin.pe',
        password: initialPassword,
      }),
    });
    assert.equal(login2.status, 200);
    const cookie2 = (login2.headers.get('set-cookie') || '').split(';')[0];
    const body2 = (await login2.json()) as { csrfToken: string };

    const newPass = 'AdminCelendin#2027!Rotated';
    const chPassRes = await fetch(`${baseUrl}/api/auth/change-password`, {
      method: 'POST',
      headers: {
        Cookie: cookie2,
        'X-CSRF-Token': body2.csrfToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        currentPassword: initialPassword,
        newPassword: newPass,
      }),
    });
    assert.equal(chPassRes.status, 200);
    const afterPwdRes = await fetch(`${baseUrl}/api/admin/stats`, {
      headers: { Cookie: cookie2 },
    });
    assert.equal(afterPwdRes.status, 401);

    // 10. Bloqueo por múltiples intentos fallidos (429)
    for (let i = 0; i < 4; i++) {
      const fail = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'admin@celendin.pe',
          password: 'WrongPassword123!',
        }),
      });
      assert.equal(fail.status, 401);
    }
    const lockedRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@celendin.pe',
        password: 'WrongPassword123!',
      }),
    });
    assert.equal(lockedRes.status, 429);

    console.log('ALL_SECURITY_TESTS_PASSED');
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

run().catch((err) => {
  console.error('SECURITY_TEST_FAILED:', err);
  process.exit(1);
});
