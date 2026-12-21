import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState, useColorScheme } from 'react-native';
import { MAX_REVIEWS_PER_ITEM } from '../constants/config';
import { getOrCreateDeviceId } from '../native/deviceId';
import {
  bannersApi,
  emergenciesApi,
  getDirectory,
  getPlaces,
  getProfile,
  saveProfile,
  transportApi,
} from '../services/api';
import { mergeWithCatalog } from '../utils/images';
import {
  consumePendingProfilePatch,
  loadOfflineCache,
  queuePendingProfilePatch,
  saveOfflineCache,
} from '../native/offlineCache';
import {
  DEFAULT_APP_SETTINGS,
  loadAppSettings,
  saveAppSettings,
} from '../native/settingsStorage';
import { normalizeDirectoryItem } from './catalogPayloads';
import { useCatalogCrudActions } from './useCatalogCrudActions';
import type {
  ActionResult,
  AdminTab,
  BusFormState,
  DirFormState,
  DirectoryItemDTO,
  EmergencyNumberDTO,
  HomeBannerDTO,
  HomeDestination,
  LanguageCode,
  LocationPreferences,
  NotificationPreferences,
  PlaceDTO,
  PlaceFormState,
  SosFormState,
  ThemeMode,
  TransportAgencyDTO,
  UpdateUserProfileDTO,
} from '../types/models';

export { MAX_REVIEWS_PER_ITEM };

export interface SavedPlacesContextValue {
  places: PlaceDTO[];
  directoryItems: DirectoryItemDTO[];
  homeBanners: HomeBannerDTO[];
  emergencyNumbers: EmergencyNumberDTO[];
  busAgencies: TransportAgencyDTO[];
  savedIds: string[];
  savedPlaces: PlaceDTO[];
  refreshing: boolean;
  showWelcome: boolean;
  setShowWelcome: React.Dispatch<React.SetStateAction<boolean>>;
  darkMode: boolean;
  setDarkMode: (value: boolean) => void;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  notificationPrefs: NotificationPreferences;
  setNotificationPref: (
    key: keyof NotificationPreferences,
    value: boolean
  ) => void;
  locationPrefs: LocationPreferences;
  setLocationPref: (key: keyof LocationPreferences, value: boolean) => void;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  offlineReady: boolean;
  setOfflineReady: (value: boolean) => void;
  weatherSyncKey: number;
  notifyLocationChanged: () => void;
  adminVisible: boolean;
  setAdminVisible: React.Dispatch<React.SetStateAction<boolean>>;
  adminInitialTab: AdminTab;
  openAdminPanel: (tab?: AdminTab) => void;
  syncPlaces: (force?: boolean) => Promise<void>;
  toggleSaved: (placeId: string) => void;
  deviceRatings: Record<string, number>;
  submitPlaceReview: (
    placeId: string,
    rating: number,
    comentario?: string,
    autor?: string
  ) => Promise<ActionResult>;
  addHomeBanner: (input: {
    etiqueta?: string;
    titulo?: string;
    subtitulo?: string;
    destino?: HomeDestination;
  }) => Promise<ActionResult<HomeBannerDTO>>;
  editHomeBanner: (
    bannerId: string,
    input: {
      etiqueta?: string;
      titulo?: string;
      subtitulo?: string;
      destino?: HomeDestination;
    }
  ) => Promise<ActionResult>;
  removeHomeBanner: (bannerId: string) => Promise<ActionResult>;
  addNewPlace: (input: Partial<PlaceFormState>) => Promise<ActionResult>;
  editPlace: (
    placeId: string,
    input: Partial<PlaceFormState>
  ) => Promise<ActionResult>;
  removePlace: (placeId: string) => Promise<ActionResult>;
  addNewDirectoryItem: (
    input: Partial<DirFormState>
  ) => Promise<ActionResult<DirectoryItemDTO>>;
  editDirectoryItem: (
    itemId: string,
    input: Partial<DirFormState>
  ) => Promise<ActionResult>;
  removeDirectoryItem: (itemId: string) => Promise<ActionResult>;
  rateDirectoryItem: (itemId: string, stars: number) => Promise<void>;
  addEmergencyNumber: (
    input: Partial<SosFormState>
  ) => Promise<ActionResult<EmergencyNumberDTO>>;
  editEmergencyNumber: (
    id: string,
    input: Partial<SosFormState>
  ) => Promise<ActionResult>;
  removeEmergencyNumber: (id: string) => Promise<ActionResult>;
  addBusAgency: (
    input: Partial<BusFormState>
  ) => Promise<ActionResult<TransportAgencyDTO>>;
  editBusAgency: (
    id: string,
    input: Partial<BusFormState>
  ) => Promise<ActionResult>;
  removeBusAgency: (id: string) => Promise<ActionResult>;
  isSaved: (id: string) => boolean;
}

const SavedPlacesContext = createContext<SavedPlacesContextValue | null>(null);

export function SavedPlacesProvider({ children }: { children: ReactNode }) {
  const [places, setPlaces] = useState<PlaceDTO[]>([]);
  const [directoryItems, setDirectoryItems] = useState<DirectoryItemDTO[]>([]);
  const [homeBanners, setHomeBanners] = useState<HomeBannerDTO[]>([]);
  const [emergencyNumbers, setEmergencyNumbers] = useState<
    EmergencyNumberDTO[]
  >([]);
  const [busAgencies, setBusAgencies] = useState<TransportAgencyDTO[]>([]);

  const systemColorScheme = useColorScheme();
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [deviceRatings, setDeviceRatings] = useState<Record<string, number>>({});
  const [refreshing, setRefreshing] = useState(false);
  const [showWelcome, setShowWelcome] = useState(true);
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');
  const [notificationPrefs, setNotificationPrefsState] =
    useState<NotificationPreferences>(DEFAULT_APP_SETTINGS.notifications);
  const [locationPrefs, setLocationPrefsState] = useState<LocationPreferences>(
    DEFAULT_APP_SETTINGS.location
  );
  const [language, setLanguageState] = useState<LanguageCode>('es');
  const [offlineReady, setOfflineReadyState] = useState(false);
  const [weatherSyncKey, setWeatherSyncKey] = useState(0);

  const darkMode =
    themeMode === 'dark' ||
    (themeMode === 'system' && systemColorScheme === 'dark');

  const [adminVisible, setAdminVisible] = useState(false);
  const [adminInitialTab, setAdminInitialTab] = useState<AdminTab>('places');

  const deletedPlaceIdsRef = useRef(new Set<string>());
  const deletedDirIdsRef = useRef(new Set<string>());
  const hasHydratedCacheRef = useRef(false);
  const hasHydratedSettingsRef = useRef(false);
  const hasStoredThemeModeRef = useRef(false);
  const syncInFlightRef = useRef<Promise<void> | null>(null);
  const lastSyncAtRef = useRef(0);
  const cacheSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const openAdminPanel = useCallback((tab: AdminTab = 'places') => {
    const safeTab: AdminTab =
      tab === 'places' || tab === 'directory' || tab === 'perfil'
        ? tab
        : 'places';
    setAdminInitialTab(safeTab);
    setAdminVisible(true);
  }, []);

  const syncPlaces = useCallback(async (force = false): Promise<void> => {
    if (syncInFlightRef.current) return syncInFlightRef.current;
    const now = Date.now();
    if (!force && lastSyncAtRef.current > 0 && now - lastSyncAtRef.current < 45000) {
      return;
    }

    const run = (async () => {
      setRefreshing(true);
      try {
        const deviceId = await getOrCreateDeviceId();
        const pendingPatch = await consumePendingProfilePatch();
        if (pendingPatch) {
          try {
            await saveProfile(deviceId, pendingPatch);
          } catch {
            await queuePendingProfilePatch(pendingPatch);
          }
        }

        const [placesRes, dirRes, profileRes, bannersRes, sosRes, transportRes] =
          await Promise.allSettled([
            getPlaces(),
            getDirectory(),
            getProfile(deviceId),
            bannersApi.list(),
            emergenciesApi.list(),
            transportApi.list(),
          ]);

        if (placesRes.status === 'fulfilled' && Array.isArray(placesRes.value)) {
          const mergedPlaces = mergeWithCatalog(placesRes.value, []).filter(
            (p) => !deletedPlaceIdsRef.current.has(p.id)
          );
          setPlaces(mergedPlaces);
          setDeviceRatings((prev) => {
            const next = { ...prev };
            for (const p of mergedPlaces) {
              const mine = p.ratingsByDevice?.find((r) => r.deviceId === deviceId);
              if (mine && mine.rating >= 1 && mine.rating <= 5) {
                next[p.id] = mine.rating;
              }
            }
            return next;
          });
        }

        if (dirRes.status === 'fulfilled' && Array.isArray(dirRes.value)) {
          setDirectoryItems(
            dirRes.value
              .filter((item) => item && item.nombre && !deletedDirIdsRef.current.has(item.id))
              .map(normalizeDirectoryItem)
          );
        }

        if (bannersRes.status === 'fulfilled' && Array.isArray(bannersRes.value)) {
          setHomeBanners(bannersRes.value);
        }
        if (sosRes.status === 'fulfilled' && Array.isArray(sosRes.value)) {
          setEmergencyNumbers(sosRes.value);
        }
        if (transportRes.status === 'fulfilled' && Array.isArray(transportRes.value)) {
          setBusAgencies(transportRes.value);
        }

        if (profileRes.status === 'fulfilled' && profileRes.value) {
          const prof = profileRes.value;
          if (Array.isArray(prof.savedPlaceIds)) setSavedIds(prof.savedPlaceIds);
          if (prof.language === 'es' || prof.language === 'en') {
            setLanguageState(prof.language);
          }
          if (typeof prof.offlineReady === 'boolean') {
            setOfflineReadyState(prof.offlineReady);
          }
        }
        lastSyncAtRef.current = Date.now();
      } catch {
        // Mantiene datos locales
      } finally {
        syncInFlightRef.current = null;
        setRefreshing(false);
      }
    })();

    syncInFlightRef.current = run;
    return run;
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const [cached, storedSettings] = await Promise.all([
        loadOfflineCache(),
        loadAppSettings(),
      ]);
      if (active && cached) {
        if (cached.places.length > 0) setPlaces((p) => (p.length > 0 ? p : cached.places));
        if (cached.directoryItems.length > 0) {
          setDirectoryItems((p) => (p.length > 0 ? p : cached.directoryItems));
        }
        if (cached.homeBanners.length > 0) {
          setHomeBanners((p) => (p.length > 0 ? p : cached.homeBanners));
        }
        if (cached.emergencyNumbers.length > 0) {
          setEmergencyNumbers((p) => (p.length > 0 ? p : cached.emergencyNumbers));
        }
        if (cached.busAgencies.length > 0) {
          setBusAgencies((p) => (p.length > 0 ? p : cached.busAgencies));
        }
        if (cached.savedIds.length > 0) {
          setSavedIds((p) => (p.length > 0 ? p : cached.savedIds));
        }
        if (Object.keys(cached.deviceRatings).length > 0) {
          setDeviceRatings((p) =>
            Object.keys(p).length > 0 ? p : cached.deviceRatings
          );
        }
        if (!storedSettings?.hasStoredThemeMode) setThemeModeState('system');
        setLanguageState(cached.language);
        setOfflineReadyState(cached.offlineReady);
      }
      if (active && storedSettings) {
        if (storedSettings.hasStoredThemeMode) {
          hasStoredThemeModeRef.current = true;
          setThemeModeState(storedSettings.settings.themeMode);
        }
        setNotificationPrefsState(storedSettings.settings.notifications);
        setLocationPrefsState(storedSettings.settings.location);
      }
      hasHydratedCacheRef.current = true;
      hasHydratedSettingsRef.current = true;
      if (active) void syncPlaces();
    })();
    return () => {
      active = false;
    };
  }, [syncPlaces]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') void syncPlaces();
    });
    return () => sub.remove();
  }, [syncPlaces]);

  useEffect(() => {
    if (places.length > 0) return;
    const timer = setInterval(() => {
      void syncPlaces();
    }, 12000);
    return () => clearInterval(timer);
  }, [places.length, syncPlaces]);

  useEffect(() => {
    if (!hasHydratedCacheRef.current) return;
    if (cacheSaveTimerRef.current) clearTimeout(cacheSaveTimerRef.current);
    cacheSaveTimerRef.current = setTimeout(() => {
      void saveOfflineCache({
        places,
        directoryItems,
        homeBanners,
        emergencyNumbers,
        busAgencies,
        savedIds,
        deviceRatings,
        darkMode,
        language,
        offlineReady,
      });
    }, 800);
    return () => {
      if (cacheSaveTimerRef.current) clearTimeout(cacheSaveTimerRef.current);
    };
  }, [
    places,
    directoryItems,
    homeBanners,
    emergencyNumbers,
    busAgencies,
    savedIds,
    deviceRatings,
    darkMode,
    language,
    offlineReady,
  ]);

  useEffect(() => {
    if (!hasHydratedSettingsRef.current) return;
    void saveAppSettings({
      themeMode,
      notifications: notificationPrefs,
      location: locationPrefs,
    });
  }, [themeMode, notificationPrefs, locationPrefs]);

  const persistProfilePatch = useCallback((patch: UpdateUserProfileDTO): void => {
    void getOrCreateDeviceId()
      .then((deviceId) => saveProfile(deviceId, patch))
      .catch(() => {
        void queuePendingProfilePatch(patch);
      });
  }, []);

  const toggleSaved = useCallback(
    (placeId: string): void => {
      setSavedIds((prev) => {
        const next = prev.includes(placeId)
          ? prev.filter((id) => id !== placeId)
          : [...prev, placeId];
        persistProfilePatch({ savedPlaceIds: next });
        return next;
      });
    },
    [persistProfilePatch]
  );

  const setThemeMode = useCallback(
    (mode: ThemeMode): void => {
      const normalized: ThemeMode =
        mode === 'dark' || mode === 'system' ? mode : 'light';
      hasStoredThemeModeRef.current = true;
      setThemeModeState(normalized);
      const nextDark =
        normalized === 'dark' ||
        (normalized === 'system' && systemColorScheme === 'dark');
      persistProfilePatch({ darkMode: nextDark });
    },
    [systemColorScheme, persistProfilePatch]
  );

  const setDarkMode = useCallback(
    (value: boolean): void => {
      setThemeMode(value ? 'dark' : 'light');
    },
    [setThemeMode]
  );

  const setNotificationPref = useCallback(
    (key: keyof NotificationPreferences, value: boolean): void => {
      setNotificationPrefsState((prev) => ({ ...prev, [key]: Boolean(value) }));
    },
    []
  );

  const setLocationPref = useCallback(
    (key: keyof LocationPreferences, value: boolean): void => {
      setLocationPrefsState((prev) => ({ ...prev, [key]: Boolean(value) }));
    },
    []
  );

  const notifyLocationChanged = useCallback((): void => {
    setWeatherSyncKey((k) => k + 1);
  }, []);

  const setLanguage = useCallback(
    (lang: LanguageCode): void => {
      const normalized: LanguageCode = lang === 'en' ? 'en' : 'es';
      setLanguageState(normalized);
      persistProfilePatch({ language: normalized });
    },
    [persistProfilePatch]
  );

  const setOfflineReady = useCallback(
    (value: boolean): void => {
      setOfflineReadyState(Boolean(value));
      persistProfilePatch({ offlineReady: Boolean(value) });
    },
    [persistProfilePatch]
  );

  const crudActions = useCatalogCrudActions({
    setPlaces,
    setDirectoryItems,
    setHomeBanners,
    setEmergencyNumbers,
    setBusAgencies,
    setSavedIds,
    deviceRatings,
    setDeviceRatings,
    deletedPlaceIdsRef,
    deletedDirIdsRef,
    notificationPrefs,
    language,
    syncPlaces,
    persistProfilePatch,
  });

  const savedIdSet = useMemo(() => new Set(savedIds), [savedIds]);

  const savedPlaces = useMemo(
    () => places.filter((p) => savedIdSet.has(p.id)),
    [places, savedIdSet]
  );

  const isSaved = useCallback((id: string) => savedIdSet.has(id), [savedIdSet]);

  const value = useMemo<SavedPlacesContextValue>(
    () => ({
      places,
      directoryItems,
      homeBanners,
      emergencyNumbers,
      busAgencies,
      savedIds,
      deviceRatings,
      savedPlaces,
      refreshing,
      showWelcome,
      setShowWelcome,
      darkMode,
      setDarkMode,
      themeMode,
      setThemeMode,
      notificationPrefs,
      setNotificationPref,
      locationPrefs,
      setLocationPref,
      language,
      setLanguage,
      offlineReady,
      setOfflineReady,
      weatherSyncKey,
      notifyLocationChanged,
      adminVisible,
      setAdminVisible,
      adminInitialTab,
      openAdminPanel,
      syncPlaces,
      toggleSaved,
      isSaved,
      ...crudActions,
    }),
    [
      places,
      directoryItems,
      homeBanners,
      emergencyNumbers,
      busAgencies,
      savedIds,
      deviceRatings,
      savedPlaces,
      refreshing,
      showWelcome,
      darkMode,
      setDarkMode,
      themeMode,
      setThemeMode,
      notificationPrefs,
      setNotificationPref,
      locationPrefs,
      setLocationPref,
      language,
      setLanguage,
      offlineReady,
      setOfflineReady,
      weatherSyncKey,
      notifyLocationChanged,
      adminVisible,
      adminInitialTab,
      openAdminPanel,
      syncPlaces,
      toggleSaved,
      isSaved,
      crudActions,
    ]
  );

  return (
    <SavedPlacesContext.Provider value={value}>
      {children}
    </SavedPlacesContext.Provider>
  );
}

export function useSavedPlaces(): SavedPlacesContextValue {
  const ctx = useContext(SavedPlacesContext);
  if (!ctx) {
    throw new Error('useSavedPlaces must be used within SavedPlacesProvider');
  }
  return ctx;
}
