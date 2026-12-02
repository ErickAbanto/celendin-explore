import type { LanguageCode, UpdateUserProfileDTO } from '@shared/types';
import { LANGUAGES } from '../constants/enums';
import { LIMITS } from '../constants/limits';
import { cleanText } from '../utils/helpers';

export function sanitizeDeviceId(rawDeviceId?: string): string {
  return cleanText(rawDeviceId || 'explorador-shilico', 64);
}

function isLanguageCode(value: unknown): value is LanguageCode {
  return typeof value === 'string' && LANGUAGES.includes(value as LanguageCode);
}

export function sanitizeProfileUpdates(
  body: UpdateUserProfileDTO = {}
): UpdateUserProfileDTO {
  const updates: UpdateUserProfileDTO = {};
  if (Array.isArray(body.savedPlaceIds)) {
    updates.savedPlaceIds = [
      ...new Set(body.savedPlaceIds.map(String)),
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
