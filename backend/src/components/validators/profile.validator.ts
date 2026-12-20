import { z } from 'zod';
import type { LanguageCode, UpdateUserProfileDTO } from '@shared/types';
import { LANGUAGES } from '../constants/enums';
import { LIMITS } from '../constants/limits';
import { cleanText } from '../utils/helpers';

const profileUpdateSchema = z
  .object({
    savedPlaceIds: z.array(z.union([z.string(), z.number()])).optional(),
    darkMode: z.boolean().optional(),
    language: z.string().optional(),
    offlineReady: z.boolean().optional(),
  })
  .passthrough();

export function sanitizeDeviceId(rawDeviceId?: string): string {
  const cleaned = cleanText(rawDeviceId || 'explorador-shilico', 64);
  return cleaned.replace(/[^a-zA-Z0-9_-]/g, '') || 'explorador-shilico';
}

function isLanguageCode(value: unknown): value is LanguageCode {
  return typeof value === 'string' && LANGUAGES.includes(value as LanguageCode);
}

export function sanitizeProfileUpdates(
  rawBody: UpdateUserProfileDTO = {}
): UpdateUserProfileDTO {
  const parsed = profileUpdateSchema.safeParse(rawBody);
  const body = parsed.success ? parsed.data : {};
  const updates: UpdateUserProfileDTO = {};

  if (Array.isArray(body.savedPlaceIds)) {
    updates.savedPlaceIds = [
      ...new Set(
        body.savedPlaceIds
          .map((id) => cleanText(String(id), 80))
          .filter(Boolean)
      ),
    ].slice(0, LIMITS.MAX_SAVED_PLACE_IDS);
  }
  if (typeof body.darkMode === 'boolean') {
    updates.darkMode = body.darkMode;
  }
  if (isLanguageCode(body.language)) {
    updates.language = body.language;
  }
  if (typeof body.offlineReady === 'boolean') {
    updates.offlineReady = body.offlineReady;
  }
  return updates;
}
