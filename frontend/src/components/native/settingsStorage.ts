import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  AppSettingsState,
  LocationPreferences,
  NotificationPreferences,
  ThemeMode,
} from '../types/models';

const APP_SETTINGS_KEY = '@celendin_explore_app_settings_v1';

export const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  general: true,
  newPlaces: true,
  waterfallsAndNature: true,
  culturalEvents: true,
  directoryUpdates: false,
  travelRecommendations: true,
};

export const DEFAULT_LOCATION_PREFS: LocationPreferences = {
  nearbyPlaces: false,
  calculateDistances: false,
};

export const DEFAULT_APP_SETTINGS: AppSettingsState = {
  themeMode: 'system',
  notifications: DEFAULT_NOTIFICATION_PREFS,
  location: DEFAULT_LOCATION_PREFS,
};

function sanitizeThemeMode(value: unknown): ThemeMode {
  if (value === 'dark' || value === 'light' || value === 'system') {
    return value;
  }
  return DEFAULT_APP_SETTINGS.themeMode;
}

function sanitizeNotifications(
  raw: Partial<NotificationPreferences> | undefined
): NotificationPreferences {
  return {
    general:
      typeof raw?.general === 'boolean'
        ? raw.general
        : DEFAULT_NOTIFICATION_PREFS.general,
    newPlaces:
      typeof raw?.newPlaces === 'boolean'
        ? raw.newPlaces
        : DEFAULT_NOTIFICATION_PREFS.newPlaces,
    waterfallsAndNature:
      typeof raw?.waterfallsAndNature === 'boolean'
        ? raw.waterfallsAndNature
        : DEFAULT_NOTIFICATION_PREFS.waterfallsAndNature,
    culturalEvents:
      typeof raw?.culturalEvents === 'boolean'
        ? raw.culturalEvents
        : DEFAULT_NOTIFICATION_PREFS.culturalEvents,
    directoryUpdates:
      typeof raw?.directoryUpdates === 'boolean'
        ? raw.directoryUpdates
        : DEFAULT_NOTIFICATION_PREFS.directoryUpdates,
    travelRecommendations:
      typeof raw?.travelRecommendations === 'boolean'
        ? raw.travelRecommendations
        : DEFAULT_NOTIFICATION_PREFS.travelRecommendations,
  };
}

function sanitizeLocation(
  raw: Partial<LocationPreferences> | undefined
): LocationPreferences {
  return {
    nearbyPlaces:
      typeof raw?.nearbyPlaces === 'boolean'
        ? raw.nearbyPlaces
        : DEFAULT_LOCATION_PREFS.nearbyPlaces,
    calculateDistances:
      typeof raw?.calculateDistances === 'boolean'
        ? raw.calculateDistances
        : DEFAULT_LOCATION_PREFS.calculateDistances,
  };
}

export async function loadAppSettings(): Promise<{
  settings: AppSettingsState;
  hasStoredThemeMode: boolean;
} | null> {
  try {
    const raw = await AsyncStorage.getItem(APP_SETTINGS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AppSettingsState> | null;
    if (!parsed || typeof parsed !== 'object') return null;

    const hasStoredThemeMode =
      parsed.themeMode === 'light' ||
      parsed.themeMode === 'dark' ||
      parsed.themeMode === 'system';

    return {
      hasStoredThemeMode,
      settings: {
        themeMode: sanitizeThemeMode(parsed.themeMode),
        notifications: sanitizeNotifications(parsed.notifications),
        location: sanitizeLocation(parsed.location),
      },
    };
  } catch {
    return null;
  }
}

export async function saveAppSettings(
  settings: AppSettingsState
): Promise<void> {
  try {
    await AsyncStorage.setItem(APP_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignora errores de almacenamiento local para no interrumpir la experiencia
  }
}
