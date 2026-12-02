import mongoose, { Schema, type Types } from 'mongoose';

export interface AdminSessionDocument {
  _id: Types.ObjectId;
  sessionIdHash: string;
  csrfTokenHash: string;
  adminId: Types.ObjectId;
  tokenVersion: number;
  ipAddress: string;
  userAgent: string;
  revokedAt: Date | null;
  expiresAt: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

const adminSessionSchema = new Schema<AdminSessionDocument>(
  {
    sessionIdHash: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    csrfTokenHash: {
      type: String,
      required: true,
    },
    adminId: {
      type: Schema.Types.ObjectId,
      ref: 'AdminUser',
      required: true,
      index: true,
    },
    tokenVersion: {
      type: Number,
      required: true,
    },
    ipAddress: {
      type: String,
      default: '',
      maxlength: 100,
    },
    userAgent: {
      type: String,
      default: '',
      maxlength: 255,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  { timestamps: true }
);

// MongoDB elimina automáticamente sesiones expiradas
adminSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const AdminSession = mongoose.model<AdminSessionDocument>(
  'AdminSession',
  adminSessionSchema
);
