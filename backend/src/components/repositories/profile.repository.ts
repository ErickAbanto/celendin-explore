import type { UpdateUserProfileDTO, UserProfileDTO } from '@shared/types';
import { UserProfile } from '../models/UserProfile';

export const findProfileByDeviceId = (deviceId: string) =>
  UserProfile.findOne({ deviceId });

export const countProfiles = () => UserProfile.countDocuments();

export const createProfile = (data: UserProfileDTO) =>
  UserProfile.create(data);

export const upsertProfile = (
  deviceId: string,
  updates: UpdateUserProfileDTO
) =>
  UserProfile.findOneAndUpdate(
    { deviceId },
    {
      $set: updates,
      $setOnInsert: { deviceId },
    },
    { new: true, upsert: true }
  );
