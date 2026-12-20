import type { Types } from 'mongoose';
import { AdminSession, type AdminSessionDocument } from '../models/AdminSession';
import { AdminUser, type AdminUserDocument } from '../models/AdminUser';

const SECRET_PROJECTION =
  '+passwordHash +passwordReset.codeHash +passwordReset.resetTokenHash';

export async function findAdminByEmailWithSecret(
  email: string
): Promise<AdminUserDocument | null> {
  return AdminUser.findOne({ email: email.trim().toLowerCase() })
    .select(SECRET_PROJECTION)
    .lean<AdminUserDocument | null>();
}

export async function findAdminForPasswordRecovery(
  authorizedEmail: string
): Promise<AdminUserDocument | null> {
  const byEmail = await findAdminByEmailWithSecret(authorizedEmail);
  if (byEmail) return byEmail;
  return AdminUser.findOne({ role: 'admin', isActive: true })
    .select(SECRET_PROJECTION)
    .lean<AdminUserDocument | null>();
}

export async function findAdminByIdWithSecret(
  adminId: string | Types.ObjectId
): Promise<AdminUserDocument | null> {
  return AdminUser.findById(adminId)
    .select(SECRET_PROJECTION)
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
        passwordReset: {
          codeHash: null,
          resetTokenHash: null,
          expiresAt: null,
          attempts: 0,
          requestedAt: null,
        },
      },
      $inc: { tokenVersion: 1 },
    }
  );
}

export async function savePasswordResetCode(
  adminId: Types.ObjectId,
  codeHash: string,
  expiresAt: Date,
  requestedAt: Date
): Promise<void> {
  await AdminUser.updateOne(
    { _id: adminId },
    {
      $set: {
        passwordReset: {
          codeHash,
          resetTokenHash: null,
          expiresAt,
          attempts: 0,
          requestedAt,
        },
      },
    }
  );
}

export async function recordFailedResetCodeAttempt(
  adminId: Types.ObjectId,
  nextAttempts: number,
  exhausted: boolean
): Promise<void> {
  if (exhausted) {
    await AdminUser.updateOne(
      { _id: adminId },
      {
        $set: {
          'passwordReset.codeHash': null,
          'passwordReset.resetTokenHash': null,
          'passwordReset.expiresAt': null,
          'passwordReset.attempts': nextAttempts,
        },
      }
    );
    return;
  }
  await AdminUser.updateOne(
    { _id: adminId },
    { $set: { 'passwordReset.attempts': nextAttempts } }
  );
}

export async function issuePasswordResetTokenHash(
  adminId: Types.ObjectId,
  resetTokenHash: string,
  expiresAt: Date
): Promise<void> {
  await AdminUser.updateOne(
    { _id: adminId },
    {
      $set: {
        'passwordReset.codeHash': null,
        'passwordReset.resetTokenHash': resetTokenHash,
        'passwordReset.expiresAt': expiresAt,
        'passwordReset.attempts': 0,
      },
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
