import type { Types } from 'mongoose';
import { AdminSession, type AdminSessionDocument } from '../models/AdminSession';
import { AdminUser, type AdminUserDocument } from '../models/AdminUser';

export async function findAdminByEmailWithSecret(
  email: string
): Promise<AdminUserDocument | null> {
  return AdminUser.findOne({ email: email.trim().toLowerCase() })
    .select('+passwordHash')
    .lean<AdminUserDocument | null>();
}

export async function findAdminByIdWithSecret(
  adminId: string | Types.ObjectId
): Promise<AdminUserDocument | null> {
  return AdminUser.findById(adminId)
    .select('+passwordHash')
    .lean<AdminUserDocument | null>();
}

export async function findAdminById(
  adminId: string | Types.ObjectId
): Promise<AdminUserDocument | null> {
  return AdminUser.findById(adminId).lean<AdminUserDocument | null>();
}

export async function countAdmins(): Promise<number> {
  return AdminUser.countDocuments();
}

export async function createAdminUser(data: {
  email: string;
  passwordHash: string;
}): Promise<AdminUserDocument> {
  const created = await AdminUser.create({
    email: data.email.trim().toLowerCase(),
    passwordHash: data.passwordHash,
    role: 'admin',
    isActive: true,
    tokenVersion: 1,
    failedLoginAttempts: 0,
    lockUntil: null,
  });
  return created.toObject();
}

export async function recordFailedLogin(
  adminId: Types.ObjectId,
  failedLoginAttempts: number,
  lockUntil: Date | null
): Promise<void> {
  await AdminUser.updateOne(
    { _id: adminId },
    { $set: { failedLoginAttempts, lockUntil } }
  );
}

export async function recordSuccessfulLogin(
  adminId: Types.ObjectId
): Promise<void> {
  await AdminUser.updateOne(
    { _id: adminId },
    {
      $set: {
        failedLoginAttempts: 0,
        lockUntil: null,
        lastLoginAt: new Date(),
      },
    }
  );
}

export async function updateAdminPasswordAndBumpVersion(
  adminId: Types.ObjectId,
  newPasswordHash: string
): Promise<void> {
  await AdminUser.updateOne(
    { _id: adminId },
    {
      $set: {
        passwordHash: newPasswordHash,
        failedLoginAttempts: 0,
        lockUntil: null,
      },
      $inc: { tokenVersion: 1 },
    }
  );
}

export async function createSession(data: {
  sessionIdHash: string;
  csrfTokenHash: string;
  adminId: Types.ObjectId;
  tokenVersion: number;
  ipAddress: string;
  userAgent: string;
  expiresAt: Date;
}): Promise<AdminSessionDocument> {
  const doc = await AdminSession.create(data);
  return doc.toObject();
}

export async function findSessionByHash(
  sessionIdHash: string
): Promise<AdminSessionDocument | null> {
  return AdminSession.findOne({ sessionIdHash }).lean<AdminSessionDocument | null>();
}

export async function updateSessionCsrfHash(
  sessionId: Types.ObjectId,
  csrfTokenHash: string
): Promise<void> {
  await AdminSession.updateOne(
    { _id: sessionId },
    { $set: { csrfTokenHash } }
  );
}

export async function revokeSessionByHash(sessionIdHash: string): Promise<void> {
  await AdminSession.updateOne(
    { sessionIdHash, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
}

export async function revokeAllSessionsForAdmin(
  adminId: Types.ObjectId
): Promise<void> {
  await AdminSession.updateMany(
    { adminId, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
}
