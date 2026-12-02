import mongoose, { Schema } from 'mongoose';
import type { UserProfileDTO } from '@shared/types';
import { LANGUAGES } from '../constants/enums';
import { LIMITS } from '../constants/limits';

export type UserProfileDocument = UserProfileDTO;

const userProfileSchema = new Schema<UserProfileDocument>(
  {
    deviceId: { type: String, required: true, unique: true, maxlength: 64 },
    savedPlaceIds: { type: [String], default: [] },
    darkMode: { type: Boolean, default: false },
    language: { type: String, enum: [...LANGUAGES], default: 'es' },
    offlineReady: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Auto-limpieza en MongoDB Free Tier tras 60 días sin actividad para evitar llenado
userProfileSchema.index(
  { updatedAt: 1 },
  { expireAfterSeconds: LIMITS.PROFILE_TTL_SECONDS }
);

export const UserProfile = mongoose.model<UserProfileDocument>(
  'UserProfile',
  userProfileSchema
);
