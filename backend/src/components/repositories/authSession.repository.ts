import type { Types } from 'mongoose';
import { AdminSession, type AdminSessionDocument } from '../models/AdminSession';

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
