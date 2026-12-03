import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  DirectoryItemDTO,
  EmergencyNumberDTO,
  HomeBannerDTO,
  LanguageCode,
  PlaceDTO,
  TransportAgencyDTO,
  UpdateUserProfileDTO,
} from '../types/models';

const CACHE_KEY = '@celendin_explore_offline_cache_v1';
const PENDING_PROFILE_KEY = '@celendin_explore_pending_profile_v1';

export interface OfflineCatalogSnapshot {
  places: PlaceDTO[];
  directoryItems: DirectoryItemDTO[];
  homeBanners: HomeBannerDTO[];
  emergencyNumbers: EmergencyNumberDTO[];
  busAgencies: TransportAgencyDTO[];
  savedIds: string[];
  deviceRatings: Record<string, number>;
  darkMode: boolean;
  language: LanguageCode;
  offlineReady: boolean;
  updatedAt: string;
}

export async function loadOfflineCache(): Promise<OfflineCatalogSnapshot | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<OfflineCatalogSnapshot> | null;
    if (!parsed || typeof parsed !== 'object') return null;

    return {
      places: Array.isArray(parsed.places) ? parsed.places : [],
      directoryItems: Array.isArray(parsed.directoryItems)
        ? parsed.directoryItems
        : [],
      homeBanners: Array.isArray(parsed.homeBanners) ? parsed.homeBanners : [],
      emergencyNumbers: Array.isArray(parsed.emergencyNumbers)
        ? parsed.emergencyNumbers
        : [],
      busAgencies: Array.isArray(parsed.busAgencies) ? parsed.busAgencies : [],
      savedIds: Array.isArray(parsed.savedIds) ? parsed.savedIds : [],
      deviceRatings:
        parsed.deviceRatings && typeof parsed.deviceRatings === 'object'
          ? parsed.deviceRatings
          : {},
      darkMode: Boolean(parsed.darkMode),
      language: parsed.language === 'en' ? 'en' : 'es',
      offlineReady: Boolean(parsed.offlineReady),
      updatedAt:
        typeof parsed.updatedAt === 'string'
          ? parsed.updatedAt
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export async function saveOfflineCache(
  snapshot: Omit<OfflineCatalogSnapshot, 'updatedAt'>
): Promise<void> {
  try {
    const payload: OfflineCatalogSnapshot = {
      ...snapshot,
      updatedAt: new Date().toISOString(),
    };
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignora errores de cuota de almacenamiento local para no interrumpir la app
  }
}

export async function queuePendingProfilePatch(
  patch: UpdateUserProfileDTO
): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(PENDING_PROFILE_KEY);
    const prev = raw ? (JSON.parse(raw) as UpdateUserProfileDTO) : {};
    await AsyncStorage.setItem(
      PENDING_PROFILE_KEY,
      JSON.stringify({ ...prev, ...patch })
    );
  } catch {
    // Ignora errores de almacenamiento
  }
}

export async function consumePendingProfilePatch(): Promise<UpdateUserProfileDTO | null> {
  try {
    const raw = await AsyncStorage.getItem(PENDING_PROFILE_KEY);
    if (!raw) return null;
    await AsyncStorage.removeItem(PENDING_PROFILE_KEY);
    const parsed = JSON.parse(raw) as UpdateUserProfileDTO | null;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}
