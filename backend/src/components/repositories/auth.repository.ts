import type { Types } from 'mongoose';
import { AdminUser, type AdminUserDocument } from '../models/AdminUser';

export * from './authSession.repository';
export * from './authRecovery.repository';

const SECRET_PROJECTION =
  '+passwordHash +passwordReset.codeHash +passwordReset.resetTokenHash';

export async function findAdminByEmailWithSecret(
  email: string
): Promise<AdminUserDocument | null> {
  return AdminUser.findOne({ email: email.trim().toLowerCase() })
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
