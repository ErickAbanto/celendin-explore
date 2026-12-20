import mongoose, { Schema, type Types } from 'mongoose';
import type { AdminRole } from '@shared/types';

export interface AdminTwoFactorConfig {
  enabled: boolean;
  method: 'totp' | null;
  secretEncrypted: string | null;
}

export interface AdminPasswordResetState {
  codeHash: string | null;
  resetTokenHash: string | null;
  expiresAt: Date | null;
  attempts: number;
  requestedAt: Date | null;
}

export interface AdminUserDocument {
  _id: Types.ObjectId;
  email: string;
  passwordHash: string;
  role: AdminRole;
  isActive: boolean;
  tokenVersion: number;
  failedLoginAttempts: number;
  lockUntil: Date | null;
  lastLoginAt: Date | null;
  twoFactor: AdminTwoFactorConfig;
  passwordReset?: AdminPasswordResetState;
  createdAt?: Date;
  updatedAt?: Date;
}

const adminUserSchema = new Schema<AdminUserDocument>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 120,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ['admin'],
      default: 'admin',
      required: true,
      immutable: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },
    tokenVersion: {
      type: Number,
      default: 1,
      required: true,
    },
    failedLoginAttempts: {
      type: Number,
      default: 0,
      required: true,
    },
    lockUntil: {
      type: Date,
      default: null,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
    twoFactor: {
      enabled: { type: Boolean, default: false },
      method: { type: String, enum: ['totp', null], default: null },
      secretEncrypted: { type: String, default: null, select: false },
    },
    passwordReset: {
      codeHash: { type: String, default: null, select: false },
      resetTokenHash: { type: String, default: null, select: false },
      expiresAt: { type: Date, default: null },
      attempts: { type: Number, default: 0 },
      requestedAt: { type: Date, default: null },
    },
  },
  { timestamps: true }
);

export const AdminUser = mongoose.model<AdminUserDocument>(
  'AdminUser',
  adminUserSchema
);
