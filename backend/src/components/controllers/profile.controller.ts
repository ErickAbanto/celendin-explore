import type { NextFunction, Request, Response } from 'express';
import type { UpdateUserProfileDTO } from '@shared/types';
import * as profileService from '../services/profile.service';

export async function getProfile(
  req: Request<{ deviceId: string }>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const profile = await profileService.getOrCreateProfile(
      req.params.deviceId
    );
    res.json(profile);
  } catch (e) {
    next(e);
  }
}

export async function updateProfile(
  req: Request<{ deviceId: string }, unknown, UpdateUserProfileDTO>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const profile = await profileService.updateProfile(
      req.params.deviceId,
      req.body
    );
    res.json(profile);
  } catch (e) {
    next(e);
  }
}
