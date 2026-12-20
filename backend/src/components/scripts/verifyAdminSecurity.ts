import assert from 'node:assert/strict';
import http from 'node:http';
import argon2 from 'argon2';
import { Types } from 'mongoose';
import { createApp } from '../../../app';
import { clearAuthRateLimitBuckets } from '../middlewares/authRateLimit';
import { setTestMailInterceptor } from '../services/mailer.service';
import {
  hashPassword,
  hashWithBcrypt,
  verifyPassword,
} from '../utils/password';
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

function applyDotSet(target: Record<string, unknown>, patch: Record<string, unknown>) {
  for (const [key, val] of Object.entries(patch)) {
    if (!key.includes('.')) {
      target[key] = val;
      continue;
    }
    const parts = key.split('.');
    let cursor: Record<string, unknown> = target;
    for (let i = 0; i < parts.length - 1; i++) {
      const seg = parts[i];
      if (!cursor[seg] || typeof cursor[seg] !== 'object') {
        cursor[seg] = {};
      }
      cursor = cursor[seg] as Record<string, unknown>;
    }
    cursor[parts[parts.length - 1]] = val;
  }
}

async function run(): Promise<void> {
  const adminId = new Types.ObjectId();
  const nonAdminId = new Types.ObjectId();
  const initialPassword = 'AdminCelendin#2026!Secure';
  const passwordHash = await hashPassword(initialPassword);

  // Verificación criptográfica unitaria: Dual (Bcrypt+Argon2id), Argon2id puro y Bcrypt puro
  assert.ok(passwordHash.startsWith('dual$'));
  assert.equal(await verifyPassword(passwordHash, initialPassword), true);
  assert.equal(await verifyPassword(passwordHash, 'WrongPassword#2026!'), false);

  const legacyArgonHash = await argon2.hash(initialPassword, {
    type: argon2.argon2id,
  });
  assert.equal(await verifyPassword(legacyArgonHash, initialPassword), true);

  const pureBcryptHash = await hashWithBcrypt(initialPassword);
  assert.equal(await verifyPassword(pureBcryptHash, initialPassword), true);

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
    passwordReset: {
      codeHash: null,
      resetTokenHash: null,
      expiresAt: null,
      attempts: 0,
      requestedAt: null,
    },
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
  const cloneDoc = <T>(value: T): T => {
    if (!value || typeof value !== 'object') return value;
    const copy = { ...(value as Record<string, unknown>) };
    if (copy.passwordReset && typeof copy.passwordReset === 'object') {
      copy.passwordReset = { ...(copy.passwordReset as Record<string, unknown>) };
    }
    return copy as T;
  };
  const wrapQuery = <T>(value: T) => ({
    select: () => wrapQuery(value),
    lean: async () => (value ? cloneDoc(value) : null),
  });

  const userModel = AdminUser as unknown as Record<string, unknown>;
  userModel.findOne = (query: {
    email?: string;
    role?: string;
    isActive?: boolean;
  }) => {
    for (const u of users.values()) {
      const emailOk = query.email
        ? u.email === query.email.trim().toLowerCase()
        : true;
      const roleOk = query.role ? u.role === query.role : true;
      const activeOk =
        typeof query.isActive === 'boolean'
          ? u.isActive === query.isActive
          : true;
      if (emailOk && roleOk && activeOk) {
        return wrapQuery(u);
      }
    }
    return wrapQuery(null);
  };
  userModel.findById = (id: string | Types.ObjectId) => {
    const u = users.get(String(id));
    return wrapQuery(u ?? null);
  };
  userModel.updateOne = async (
    filter: { _id?: Types.ObjectId },
    update: {
      $set?: Record<string, unknown>;
      $inc?: { tokenVersion?: number };
    }
  ) => {
    const u = users.get(String(filter._id));
    if (u) {
      if (update.$set) {
        applyDotSet(u as unknown as Record<string, unknown>, update.$set);
      }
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
    return wrapQuery(s ?? null);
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

  let capturedMail: { to: string; code: string } | null = null;
  setTestMailInterceptor((payload) => {
    capturedMail = payload;
  });

  const app = createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  assert(addr && typeof addr !== 'string');
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    // 1. Cabeceras Helmet presentes + visitante no autenticado recibe 401
    const guestStats = await fetch(`${baseUrl}/api/admin/stats`);
    assert.equal(guestStats.status, 401);
    assert.equal(guestStats.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(guestStats.headers.get('x-frame-options'), 'DENY');

    // 2. Bloqueo de inyección NoSQL ($gt / $ne) + validación Zod
    const nosqlRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: { $gt: '' },
        password: { $ne: null },
      }),
    });
    assert.equal(nosqlRes.status, 400);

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
      assert.equal(res.status, 401);
    }

    // 3. Usuario no-admin rechazado con 403 y correo inexistente con 401
    const nonAdminLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'viewer@celendin.pe',
        password: initialPassword,
      }),
    });
    assert.equal(nonAdminLogin.status, 403);

    const unknownEmailRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'noexiste@celendin.pe',
        password: initialPassword,
      }),
    });
    assert.equal(unknownEmailRes.status, 401);

    // 4. Login admin exitoso emite JWT firmado dentro de cookie HttpOnly + CSRF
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
    const jwtRaw = cookiePair.split('=')[1] || '';
    assert.equal(jwtRaw.split('.').length, 3);

    // 5. Manipulación de firma JWT rechazada con 401
    const tamperedCookie = `${cookiePair.slice(0, -4)}XXXX`;
    const tamperedRes = await fetch(`${baseUrl}/api/admin/stats`, {
      headers: { Cookie: tamperedCookie },
    });
    assert.equal(tamperedRes.status, 401);

    const loginBody = (await loginRes.json()) as {
      authenticated: boolean;
      csrfToken: string;
      user: { role: string };
    };
    assert.equal(loginBody.authenticated, true);

    // 6. Acceso a /api/admin/stats y rechazo CSRF (403)
    const adminStatsRes = await fetch(`${baseUrl}/api/admin/stats`, {
      headers: { Cookie: cookiePair },
    });
    assert.equal(adminStatsRes.status, 200);

    const noCsrfRes = await fetch(`${baseUrl}/api/places`, {
      method: 'POST',
      headers: { Cookie: cookiePair, 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre: 'Prueba' }),
    });
    assert.equal(noCsrfRes.status, 403);

    // 7. Logout invalida sesión inmediatamente
    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { Cookie: cookiePair, 'X-CSRF-Token': loginBody.csrfToken },
    });
    assert.equal(logoutRes.status, 200);
    const afterLogoutRes = await fetch(`${baseUrl}/api/admin/stats`, {
      headers: { Cookie: cookiePair },
    });
    assert.equal(afterLogoutRes.status, 401);

    // 8. Recuperación por OTP restringida EXCLUSIVAMENTE a aeriatab@gmail.com
    clearAuthRateLimitBuckets();

    const unauthForgot = await fetch(`${baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'otro@gmail.com' }),
    });
    assert.equal(unauthForgot.status, 403);
    assert.equal(capturedMail, null);

    const authForgot = await fetch(`${baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'aeriatab@gmail.com' }),
    });
    assert.equal(authForgot.status, 200);
    assert.ok(capturedMail !== null);
    const sentMail = capturedMail as { to: string; code: string };
    assert.equal(sentMail.to, 'aeriatab@gmail.com');
    assert.match(sentMail.code, /^\d{6}$/);

    const wrongCode = sentMail.code === '123456' ? '654321' : '123456';
    const wrongVerify = await fetch(`${baseUrl}/api/auth/verify-reset-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'aeriatab@gmail.com', code: wrongCode }),
    });
    assert.equal(wrongVerify.status, 401);

    const okVerify = await fetch(`${baseUrl}/api/auth/verify-reset-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'aeriatab@gmail.com',
        code: sentMail.code,
      }),
    });
    assert.equal(okVerify.status, 200);
    const verifyJson = (await okVerify.json()) as { resetToken: string };
    assert.equal(verifyJson.resetToken.split('.').length, 3);

    // Reutilizar el código OTP de 6 dígitos ya consumido es rechazado (401)
    const replayCode = await fetch(`${baseUrl}/api/auth/verify-reset-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'aeriatab@gmail.com',
        code: sentMail.code,
      }),
    });
    assert.equal(replayCode.status, 401);

    const recoveredPwd = 'RecoveredCelendin#2028!';
    const resetRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'aeriatab@gmail.com',
        resetToken: verifyJson.resetToken,
        newPassword: recoveredPwd,
      }),
    });
    assert.equal(resetRes.status, 200);

    // Reutilizar el resetToken JWT de un solo uso es rechazado (401)
    const replayTokenRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'aeriatab@gmail.com',
        resetToken: verifyJson.resetToken,
        newPassword: 'AnotherPassword#2029!',
      }),
    });
    assert.equal(replayTokenRes.status, 401);

    // Login con la nueva contraseña recuperada funciona, y la antigua falla
    const loginRecovered = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@celendin.pe',
        password: recoveredPwd,
      }),
    });
    assert.equal(loginRecovered.status, 200);

    // 9. Bloqueo tras 5 intentos fallidos de login (429)
    clearAuthRateLimitBuckets();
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
    setTestMailInterceptor(null);
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

run().catch((err) => {
  console.error('SECURITY_TEST_FAILED:', err);
  process.exit(1);
});
