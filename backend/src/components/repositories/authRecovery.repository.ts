import type { Types } from 'mongoose';
import { AdminUser, type AdminUserDocument } from '../models/AdminUser';

const SECRET_PROJECTION =
  '+passwordHash +passwordReset.codeHash +passwordReset.resetTokenHash';

export async function findAdminForPasswordRecovery(
  authorizedEmail: string
): Promise<AdminUserDocument | null> {
  const byEmail = await AdminUser.findOne({
    email: authorizedEmail.trim().toLowerCase(),
  })
    .select(SECRET_PROJECTION)
    .lean<AdminUserDocument | null>();
  if (byEmail) return byEmail;
  return AdminUser.findOne({ role: 'admin', isActive: true })
    .select(SECRET_PROJECTION)
    .lean<AdminUserDocument | null>();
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
