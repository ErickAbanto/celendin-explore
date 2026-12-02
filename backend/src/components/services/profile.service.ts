import type { UpdateUserProfileDTO, UserProfileDTO } from '@shared/types';
import * as profileRepo from '../repositories/profile.repository';
import { LIMITS } from '../constants/limits';
import {
  sanitizeDeviceId,
  sanitizeProfileUpdates,
} from '../validators/profile.validator';

export async function getOrCreateProfile(
  rawDeviceId?: string
): Promise<UserProfileDTO> {
  const deviceId = sanitizeDeviceId(rawDeviceId);
  const existing = await profileRepo.findProfileByDeviceId(deviceId);
  if (existing) return existing;

  const defaultProf: UserProfileDTO = {
    deviceId,
    savedPlaceIds: [],
    darkMode: false,
    language: 'es',
    offlineReady: false,
  };
  const totalProfiles = await profileRepo.countProfiles();
  if (totalProfiles >= LIMITS.MAX_PROFILES_FREE_TIER) {
    return defaultProf;
  }
  return profileRepo.createProfile(defaultProf);
}

export async function updateProfile(
  rawDeviceId: string | undefined,
  body: UpdateUserProfileDTO
): Promise<UserProfileDTO> {
  const deviceId = sanitizeDeviceId(rawDeviceId);
  const updates = sanitizeProfileUpdates(body);
  return profileRepo.upsertProfile(deviceId, updates);
}
