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
import { DEVICE_ID, MAX_REVIEWS_PER_ITEM } from '../constants/config';
import {
  addDirectoryReview,
  addPlaceReview,
  bannersApi,
  createDirectoryItem,
  createPlace,
  deleteDirectoryItem,
  deletePlace,
  emergenciesApi,
  geocodePlaceInGoogle,
  getDirectory,
  getPlaces,
  getProfile,
  resolvePlaceMapLink,
  saveProfile,
  transportApi,
  updateDirectoryItem,
  updatePlace,
} from '../services/api';
import { mergeWithCatalog, normalizePlace } from '../utils/images';
import { normalizePhonePair } from '../utils/phone';
import { buildSlugId } from '../utils/slug';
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
import { sendLocalNotification } from '../native/platformPermissions';
import {
  clearOfflineMapStorage,
  downloadOfflineProvinceMap,
  estimatePlaceMetricsFromCelendin,
  fetchAndCacheAllPlaceRoutes,
  fetchAndCacheCelendinStreets,
  fetchSingleRoadRoute,
  loadOfflineMapMetadata,
  removeCachedRoadRoute,
  saveCachedRoadRoute,
} from '../native/offlineMapStorage';
import {
  clearMapLibreOfflinePacks,
  downloadMapLibreOfflinePack,
  isMapLibreNativeAvailable,
  loadMapLibreMetadata,
} from '../native/mapLibreOffline';
import {
  CELENDIN_CENTER,
  extractCoordsFromMapInput,
  geocodePlaceWithDetails,
  resolvePlaceCoordinates,
  reverseGeocodeCoords,
} from '../utils/offlineMapMath';
import type {
  ActionResult,
  AdminTab,
  BusFormState,
  CreateDirectoryItemDTO,
  CreatePlaceDTO,
  DirFormState,
  DirectoryItemDTO,
  EmergencyNumberDTO,
  HomeBannerDTO,
  HomeDestination,
  LanguageCode,
  LocationPreferences,
  NotificationPreferences,
  OfflineMapMetadata,
  OfflineMapProgress,
  OfflineMapRadiusKm,
  OfflineMapStyleId,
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
  offlineMapMeta: OfflineMapMetadata | null;
  offlineMapDownloading: boolean;
  offlineMapProgress: OfflineMapProgress | null;
  offlineMapError: string | null;
  offlineMapVisible: boolean;
  offlineMapTargetPlaceId: string | null;
  openOfflineMap: (placeId?: string) => void;
  closeOfflineMap: () => void;
  startOfflineMapDownload: (
    radiusKm: OfflineMapRadiusKm,
    styleId?: OfflineMapStyleId
  ) => Promise<void>;
  cancelOfflineMapDownload: () => void;
  removeOfflineMap: () => Promise<void>;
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

function dbError(e: unknown): ActionResult<never> {
  const detail = e instanceof Error && e.message ? ` (${e.message})` : '';
  return {
    ok: false,
    error: `No se pudo guardar en la base de datos${detail}. Verifica tu conexión a internet e inténtalo de nuevo.`,
  };
}

function normalizeDirectoryItem(item: DirectoryItemDTO): DirectoryItemDTO {
  const cleanImagen =
    typeof item.imagen === 'string' && !item.imagen.startsWith('/images/')
      ? item.imagen
      : '';
  return {
    ...item,
    id: item.id || item._id || '',
    imagen: cleanImagen,
    imagenUrl: cleanImagen ? item.imagenUrl : '',
    rating: item.rating ?? '0.0',
    ratingSum: typeof item.ratingSum === 'number' ? item.ratingSum : 0,
    resenasCount: typeof item.resenasCount === 'number' ? item.resenasCount : 0,
  };
}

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
  const [offlineMapMeta, setOfflineMapMeta] =
    useState<OfflineMapMetadata | null>(null);
  const [offlineMapDownloading, setOfflineMapDownloading] = useState(false);
  const [offlineMapProgress, setOfflineMapProgress] =
    useState<OfflineMapProgress | null>(null);
  const [offlineMapError, setOfflineMapError] = useState<string | null>(null);
  const [offlineMapVisible, setOfflineMapVisible] = useState(false);
  const [offlineMapTargetPlaceId, setOfflineMapTargetPlaceId] = useState<
    string | null
  >(null);
  const [weatherSyncKey, setWeatherSyncKey] = useState(0);
  const cancelMapDownloadRef = useRef(false);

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
    if (syncInFlightRef.current) {
      return syncInFlightRef.current;
    }
    const now = Date.now();
    if (!force && lastSyncAtRef.current > 0 && now - lastSyncAtRef.current < 45000) {
      return;
    }

    const run = (async () => {
      setRefreshing(true);
      try {
        const pendingPatch = await consumePendingProfilePatch();
        if (pendingPatch) {
          try {
            await saveProfile(DEVICE_ID, pendingPatch);
          } catch {
            await queuePendingProfilePatch(pendingPatch);
          }
        }

        const [placesRes, dirRes, profileRes, bannersRes, sosRes, transportRes] =
          await Promise.allSettled([
            getPlaces(),
            getDirectory(),
            getProfile(DEVICE_ID),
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
              const mine = p.ratingsByDevice?.find((r) => r.deviceId === DEVICE_ID);
              if (mine && mine.rating >= 1 && mine.rating <= 5) {
                next[p.id] = mine.rating;
              }
            }
            return next;
          });
        }

        if (dirRes.status === 'fulfilled' && Array.isArray(dirRes.value)) {
          const cleanDir = dirRes.value
            .filter(
              (item) =>
                item &&
                item.nombre &&
                !deletedDirIdsRef.current.has(item.id)
            )
            .map(normalizeDirectoryItem);
          setDirectoryItems(cleanDir);
        }

        if (bannersRes.status === 'fulfilled' && Array.isArray(bannersRes.value)) {
          setHomeBanners(bannersRes.value);
        }
        if (sosRes.status === 'fulfilled' && Array.isArray(sosRes.value)) {
          setEmergencyNumbers(sosRes.value);
        }
        if (
          transportRes.status === 'fulfilled' &&
          Array.isArray(transportRes.value)
        ) {
          setBusAgencies(transportRes.value);
        }

        if (profileRes.status === 'fulfilled' && profileRes.value) {
          const prof = profileRes.value;
          if (Array.isArray(prof.savedPlaceIds)) {
            setSavedIds(prof.savedPlaceIds);
          }
          if (
            typeof prof.darkMode === 'boolean' &&
            !hasStoredThemeModeRef.current
          ) {
            // Mantener tema del sistema por defecto salvo que el usuario haya elegido uno
          }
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
      const [cached, storedSettings, mapMeta, mapLibreMeta] = await Promise.all([
        loadOfflineCache(),
        loadAppSettings(),
        loadOfflineMapMetadata(),
        loadMapLibreMetadata(),
      ]);
      const effectiveMeta = isMapLibreNativeAvailable()
        ? mapLibreMeta || mapMeta
        : mapMeta;
      if (active && effectiveMeta) {
        setOfflineMapMeta(effectiveMeta);
      }
      if (active && cached) {
        if (cached.places.length > 0) {
          setPlaces((prev) => (prev.length > 0 ? prev : cached.places));
        }
        if (cached.directoryItems.length > 0) {
          setDirectoryItems((prev) =>
            prev.length > 0 ? prev : cached.directoryItems
          );
        }
        if (cached.homeBanners.length > 0) {
          setHomeBanners((prev) =>
            prev.length > 0 ? prev : cached.homeBanners
          );
        }
        if (cached.emergencyNumbers.length > 0) {
          setEmergencyNumbers((prev) =>
            prev.length > 0 ? prev : cached.emergencyNumbers
          );
        }
        if (cached.busAgencies.length > 0) {
          setBusAgencies((prev) =>
            prev.length > 0 ? prev : cached.busAgencies
          );
        }
        if (cached.savedIds.length > 0) {
          setSavedIds((prev) => (prev.length > 0 ? prev : cached.savedIds));
        }
        if (Object.keys(cached.deviceRatings).length > 0) {
          setDeviceRatings((prev) =>
            Object.keys(prev).length > 0 ? prev : cached.deviceRatings
          );
        }
        if (!storedSettings?.hasStoredThemeMode) {
          setThemeModeState('system');
        }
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
      if (active) {
        void syncPlaces();
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Sincroniza automáticamente al volver a la app o si aún no hay datos cargados
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void syncPlaces();
      }
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (places.length > 0) return;
    const timer = setInterval(() => {
      void syncPlaces();
    }, 12000);
    return () => clearInterval(timer);
  }, [places.length]);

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

  const persistProfilePatch = (patch: UpdateUserProfileDTO): void => {
    saveProfile(DEVICE_ID, patch).catch(() => {
      void queuePendingProfilePatch(patch);
    });
  };

  const toggleSaved = (placeId: string): void => {
    setSavedIds((prev) => {
      const next = prev.includes(placeId)
        ? prev.filter((id) => id !== placeId)
        : [...prev, placeId];
      persistProfilePatch({ savedPlaceIds: next });
      return next;
    });
  };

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
    [systemColorScheme]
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

  const openOfflineMap = useCallback((placeId?: string): void => {
    setOfflineMapTargetPlaceId(placeId || null);
    setOfflineMapVisible(true);
  }, []);

  const closeOfflineMap = useCallback((): void => {
    setOfflineMapVisible(false);
  }, []);

  const startOfflineMapDownload = useCallback(
    async (
      radiusKm: OfflineMapRadiusKm,
      styleId: OfflineMapStyleId = 'esri_streets'
    ): Promise<void> => {
      if (offlineMapDownloading) return;
      cancelMapDownloadRef.current = false;
      setOfflineMapError(null);
      setOfflineMapDownloading(true);
      setOfflineMapProgress({ completed: 0, total: 1, bytes: 0 });
      try {
        const res = isMapLibreNativeAvailable()
          ? await (async () => {
              const packRes = await downloadMapLibreOfflinePack({
                radiusKm,
                styleId,
                onProgress: (p) => setOfflineMapProgress(p),
                shouldCancel: () => cancelMapDownloadRef.current,
              });
              if (packRes.ok && !cancelMapDownloadRef.current) {
                void Promise.allSettled([
                  fetchAndCacheAllPlaceRoutes(places),
                  fetchAndCacheCelendinStreets(),
                ]);
              }
              return packRes;
            })()
          : await downloadOfflineProvinceMap({
              radiusKm,
              styleId,
              places,
              onProgress: (p) => setOfflineMapProgress(p),
              shouldCancel: () => cancelMapDownloadRef.current,
            });
        if (res.ok && res.metadata) {
          setOfflineMapMeta(res.metadata);
          setOfflineReadyState(true);
          persistProfilePatch({ offlineReady: true });
        } else if (!res.cancelled && res.error) {
          setOfflineMapError(res.error);
        }
      } catch {
        setOfflineMapError(
          'No se pudo completar la descarga del mapa. Verifica tu conexión.'
        );
      } finally {
        setOfflineMapDownloading(false);
      }
    },
    [offlineMapDownloading, places]
  );

  const cancelOfflineMapDownload = useCallback((): void => {
    cancelMapDownloadRef.current = true;
  }, []);

  const removeOfflineMap = useCallback(async (): Promise<void> => {
    await Promise.all([clearMapLibreOfflinePacks(), clearOfflineMapStorage()]);
    setOfflineMapMeta(null);
    setOfflineMapProgress(null);
    setOfflineMapError(null);
  }, []);

  const setLanguage = (lang: LanguageCode): void => {
    const normalized: LanguageCode = lang === 'en' ? 'en' : 'es';
    setLanguageState(normalized);
    persistProfilePatch({ language: normalized });
  };

  const setOfflineReady = (value: boolean): void => {
    setOfflineReadyState(Boolean(value));
    persistProfilePatch({ offlineReady: Boolean(value) });
  };

  const buildBannerPayload = (input: {
    etiqueta?: string;
    titulo?: string;
    subtitulo?: string;
    destino?: HomeDestination;
  }) => ({
    etiqueta: (
      String(input?.etiqueta || 'DESTACADO EN INICIO').trim() ||
      'DESTACADO EN INICIO'
    ).toUpperCase(),
    titulo: String(input?.titulo || '').trim(),
    subtitulo: String(input?.subtitulo || '').trim(),
    destino: (
      input?.destino === 'Lugares' || input?.destino === 'Perfil / Offline'
        ? input.destino
        : 'Directorio'
    ) as HomeDestination,
  });

  const addHomeBanner = async (input: {
    etiqueta?: string;
    titulo?: string;
    subtitulo?: string;
    destino?: HomeDestination;
  }): Promise<ActionResult<HomeBannerDTO>> => {
    const payload = buildBannerPayload(input);
    if (!payload.titulo) {
      return {
        ok: false,
        error: 'El título del bloque de Inicio es obligatorio.',
      };
    }
    try {
      const created = await bannersApi.create({
        ...payload,
        id: buildSlugId('home', payload.titulo),
      });
      setHomeBanners((prev) => [...prev, created]);
      return { ok: true, item: created };
    } catch (e) {
      return dbError(e);
    }
  };

  const editHomeBanner = async (
    bannerId: string,
    input: {
      etiqueta?: string;
      titulo?: string;
      subtitulo?: string;
      destino?: HomeDestination;
    }
  ): Promise<ActionResult> => {
    const payload = buildBannerPayload(input);
    if (!payload.titulo) {
      return {
        ok: false,
        error: 'El título del bloque de Inicio es obligatorio.',
      };
    }
    try {
      const updated = await bannersApi.update(bannerId, payload);
      setHomeBanners((prev) =>
        prev.map((b) => (b.id === bannerId ? { ...b, ...updated } : b))
      );
      return { ok: true };
    } catch (e) {
      return dbError(e);
    }
  };

  const removeHomeBanner = async (bannerId: string): Promise<ActionResult> => {
    try {
      await bannersApi.remove(bannerId);
      setHomeBanners((prev) => prev.filter((b) => b.id !== bannerId));
      return { ok: true };
    } catch (e) {
      return dbError(e);
    }
  };

  const buildPlacePayload = (
    input: Partial<PlaceFormState>,
    isNew: boolean
  ): { error?: string; payload?: CreatePlaceDTO } => {
    const nombre = String(input?.nombre || '').trim();
    const ubicacion = String(input?.ubicacion || '').trim();
    const desc = String(input?.desc || '').trim();
    const categoria = String(input?.categoria || 'Naturaleza').trim();
    if (!nombre || !ubicacion || !desc) {
      return {
        error: isNew
          ? 'Completa el nombre, ubicación y descripción.'
          : 'Nombre, ubicación y descripción son obligatorios.',
      };
    }

    const direccionCorta =
      String(input?.direccionCorta || ubicacion).trim() || ubicacion;
    const distanciaCorta =
      String(input?.distanciaCorta || 'Centro').trim() || 'Centro';
    const altitudTexto =
      String(input?.altitudTexto || '2,625 m').trim() || '2,625 m';
    const precioTexto =
      String(input?.precioTexto || 'Libre').trim() || 'Libre';
    const horario =
      String(input?.horario || '8:00 am – 5:00 pm').trim() ||
      '8:00 am – 5:00 pm';
    const tiempoEstimado = isNew
      ? String(input?.tiempoEstimado || '').trim() || horario
      : String(input?.tiempoEstimado || '').trim();
    const llevar =
      String(input?.llevar || 'Calzado cómodo, agua y cámara.').trim() ||
      'Calzado cómodo, agua y cámara.';
    const mejorHorario =
      String(input?.mejorHorario || horario).trim() || horario;
    const dificultad =
      String(input?.dificultad || 'Fácil – Moderada').trim() ||
      'Fácil – Moderada';
    const imagen = String(input?.imagen || '').trim();
    const mapEmbedUrl = String(input?.mapEmbedUrl || '').trim();
    const mapsQuery =
      String(input?.mapsQuery || '').trim() ||
      `${nombre}, ${ubicacion}, Celendín, Cajamarca, Perú`;

    const rawLat = Number(input?.lat);
    const rawLng = Number(input?.lng);
    const hasExplicitCoords =
      input?.lat !== undefined &&
      input?.lat !== '' &&
      input?.lng !== undefined &&
      input?.lng !== '' &&
      Number.isFinite(rawLat) &&
      Number.isFinite(rawLng) &&
      Math.abs(rawLat) <= 90 &&
      Math.abs(rawLng) <= 180;
    const extracted = extractCoordsFromMapInput(mapEmbedUrl || mapsQuery);
    const lat = hasExplicitCoords ? rawLat : extracted?.latitude;
    const lng = hasExplicitCoords ? rawLng : extracted?.longitude;

    return {
      payload: {
        nombre,
        ubicacion,
        direccionCorta,
        distancia: `A ${distanciaCorta} de Celendín`,
        distanciaCorta,
        distanciaGrid: distanciaCorta,
        altitudTexto,
        categoria,
        categoriaFiltro: categoria,
        precioTexto,
        horario,
        tiempoEstimado,
        tips: { llevar, mejorHorario, dificultad },
        desc,
        imagen,
        mapEmbedUrl,
        ...(lat !== undefined && lng !== undefined ? { lat, lng } : {}),
        mapsQuery,
        esExperienciaHoy: Boolean(input?.esExperienciaHoy),
      },
    };
  };

  const enrichPlaceInputBeforeSave = async (
    rawInput: Partial<PlaceFormState>,
    isNew: boolean
  ): Promise<{ error?: string; enriched?: Partial<PlaceFormState> }> => {
    const nombre = String(rawInput?.nombre || '').trim();
    const desc = String(rawInput?.desc || '').trim();
    if (!nombre || !desc) {
      return {
        error: isNew
          ? 'Completa el nombre y la descripción.'
          : 'Nombre y descripción son obligatorios.',
      };
    }

    const next: Partial<PlaceFormState> = { ...rawInput };
    const mapUrl = String(next.mapEmbedUrl || '').trim();
    const mapsQuery = String(next.mapsQuery || '').trim();

    let latNum = Number(next.lat);
    let lngNum = Number(next.lng);
    let hasCoords =
      String(next.lat || '').trim() !== '' &&
      String(next.lng || '').trim() !== '' &&
      Number.isFinite(latNum) &&
      Number.isFinite(lngNum) &&
      Math.abs(latNum) <= 90 &&
      Math.abs(lngNum) <= 180;

    if (!hasCoords) {
      const fromText = extractCoordsFromMapInput(mapUrl || mapsQuery);
      if (fromText) {
        latNum = fromText.latitude;
        lngNum = fromText.longitude;
        hasCoords = true;
      } else if (
        /^https?:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps|maps\.google\.com|www\.google\.com\/maps|google\.com\/maps)/i.test(
          mapUrl
        )
      ) {
        const resolved = await resolvePlaceMapLink(mapUrl).catch(() => null);
        if (
          resolved &&
          typeof resolved.lat === 'number' &&
          typeof resolved.lng === 'number'
        ) {
          latNum = resolved.lat;
          lngNum = resolved.lng;
          hasCoords = true;
        }
      }
    }

    let geoShortLoc: string | undefined;
    let geoFullLoc: string | undefined;

    if (!hasCoords) {
      const searchQ =
        mapsQuery ||
        [nombre, String(next.ubicacion || '').trim(), 'Celendín, Cajamarca, Perú']
          .filter(Boolean)
          .join(', ');
      const geo = await geocodePlaceWithDetails(searchQ, geocodePlaceInGoogle);
      if (geo) {
        latNum = geo.latitude;
        lngNum = geo.longitude;
        hasCoords = true;
        geoShortLoc = geo.shortLoc;
        geoFullLoc = geo.fullLoc;
      }
    }

    if (hasCoords) {
      next.lat = String(Number(latNum.toFixed(6)));
      next.lng = String(Number(lngNum.toFixed(6)));

      if (
        !String(next.ubicacion || '').trim() ||
        !String(next.direccionCorta || '').trim()
      ) {
        const rev = geoFullLoc
          ? { shortLoc: geoShortLoc || 'Celendín', fullLoc: geoFullLoc }
          : await reverseGeocodeCoords(latNum, lngNum);
        if (!String(next.ubicacion || '').trim()) {
          next.ubicacion = rev?.fullLoc || 'Celendín, Cajamarca';
        }
        if (!String(next.direccionCorta || '').trim()) {
          next.direccionCorta = rev?.shortLoc || 'Celendín';
        }
      }

      if (
        !String(next.distanciaCorta || '').trim() ||
        !String(next.altitudTexto || '').trim() ||
        !String(next.tiempoEstimado || '').trim()
      ) {
        const metrics = await estimatePlaceMetricsFromCelendin({
          latitude: latNum,
          longitude: lngNum,
        }).catch(() => null);
        if (metrics) {
          if (!String(next.distanciaCorta || '').trim()) {
            next.distanciaCorta = metrics.distanciaCorta;
          }
          if (!String(next.altitudTexto || '').trim() && metrics.altitudTexto) {
            next.altitudTexto = metrics.altitudTexto;
          }
          if (!String(next.tiempoEstimado || '').trim()) {
            next.tiempoEstimado = metrics.tiempoEstimado;
          }
        }
      }
    }

    if (!String(next.ubicacion || '').trim()) {
      next.ubicacion = 'Celendín, Cajamarca';
    }
    if (!String(next.direccionCorta || '').trim()) {
      next.direccionCorta = 'Celendín';
    }

    return { enriched: next };
  };

  const addNewPlace = async (
    input: Partial<PlaceFormState>
  ): Promise<ActionResult> => {
    const { error: enrichError, enriched } = await enrichPlaceInputBeforeSave(
      input,
      true
    );
    if (enrichError || !enriched) return { ok: false, error: enrichError };

    const { error, payload } = buildPlacePayload(enriched, true);
    if (error || !payload) return { ok: false, error };

    const newPlace: CreatePlaceDTO = {
      ...payload,
      id: buildSlugId('lugar', payload.nombre),
      etiquetaDestacado: payload.categoria,
      historia: '',
      actividades: '',
    };

    try {
      const created = await createPlace(newPlace);
      const saved = normalizePlace({
        ...created,
        ...(payload.lat !== undefined && payload.lng !== undefined
          ? { lat: payload.lat, lng: payload.lng }
          : {}),
        esExperienciaHoy: Boolean(input?.esExperienciaHoy),
      });
      setPlaces((prev) => [saved, ...prev.filter((p) => p.id !== saved.id)]);

      const destCoords = resolvePlaceCoordinates(saved);
      if (destCoords) {
        void fetchSingleRoadRoute(CELENDIN_CENTER, saved.id, destCoords).then(
          (route) => {
            if (route) void saveCachedRoadRoute(route);
          }
        );
      }

      if (notificationPrefs.general && notificationPrefs.newPlaces) {
        void sendLocalNotification(
          saved.nombre,
          language === 'en'
            ? `New tourist destination added in ${saved.direccionCorta || 'Celendín'}.`
            : `Nuevo destino turístico disponible en ${saved.direccionCorta || 'Celendín'}.`
        );
      }

      return { ok: true, place: saved };
    } catch (e) {
      return dbError(e);
    }
  };

  const editPlace = async (
    placeId: string,
    input: Partial<PlaceFormState>
  ): Promise<ActionResult> => {
    const { error: enrichError, enriched } = await enrichPlaceInputBeforeSave(
      input,
      false
    );
    if (enrichError || !enriched) return { ok: false, error: enrichError };

    const { error, payload } = buildPlacePayload(enriched, false);
    if (error || !payload) return { ok: false, error };

    try {
      const updated = await updatePlace(placeId, payload);
      let updatedPlace: PlaceDTO | null = null;
      setPlaces((prev) =>
        prev.map((item) => {
          if (item.id !== placeId) return item;
          updatedPlace = normalizePlace({
            ...item,
            ...payload,
            ...(updated || {}),
            esExperienciaHoy: Boolean(input?.esExperienciaHoy),
          });
          return updatedPlace;
        })
      );

      const destCoords = resolvePlaceCoordinates(
        updatedPlace || { id: placeId, ...payload }
      );
      if (destCoords) {
        void fetchSingleRoadRoute(CELENDIN_CENTER, placeId, destCoords).then(
          (route) => {
            if (route) void saveCachedRoadRoute(route);
          }
        );
      }

      return { ok: true };
    } catch (e) {
      return dbError(e);
    }
  };

  const removePlace = async (placeId: string): Promise<ActionResult> => {
    try {
      await deletePlace(placeId);
    } catch (e) {
      return dbError(e);
    }
    deletedPlaceIdsRef.current.add(placeId);
    void removeCachedRoadRoute(placeId);
    setPlaces((prev) => prev.filter((item) => item.id !== placeId));
    setSavedIds((prev) => {
      if (!prev.includes(placeId)) return prev;
      const next = prev.filter((id) => id !== placeId);
      persistProfilePatch({ savedPlaceIds: next });
      return next;
    });
    return { ok: true };
  };

  const submitPlaceReview = async (
    placeId: string,
    rating: number
  ): Promise<ActionResult> => {
    const cleanRating = Math.min(5, Math.max(1, Math.round(Number(rating) || 5)));
    const previousVote = deviceRatings[placeId];

    setDeviceRatings((prev) => ({ ...prev, [placeId]: cleanRating }));

    setPlaces((prev) =>
      prev.map((item) => {
        if (item.id !== placeId) return item;
        const count = Number(item.resenasCount ?? 0);
        const prevSum = Number(item.ratingSum ?? Number(item.rating || 0) * count);
        const nextCount = previousVote ? Math.max(1, count) : count + 1;
        const nextSum = previousVote
          ? Math.max(0, prevSum - previousVote + cleanRating)
          : prevSum + cleanRating;
        return {
          ...item,
          resenasCount: nextCount,
          ratingSum: nextSum,
          rating: nextCount > 0 ? (nextSum / nextCount).toFixed(1) : '0.0',
        };
      })
    );

    try {
      const updated = await addPlaceReview(placeId, {
        rating: cleanRating,
        deviceId: DEVICE_ID,
      });
      setPlaces((prev) =>
        prev.map((item) =>
          item.id === placeId
            ? {
                ...item,
                rating: updated.rating,
                ratingSum: updated.ratingSum,
                resenasCount: updated.resenasCount,
                ratingsByDevice: updated.ratingsByDevice,
              }
            : item
        )
      );
      return { ok: true };
    } catch {
      return { ok: true };
    }
  };

  const buildDirectoryPayload = (
    input: Partial<DirFormState>,
    isNew: boolean
  ): { error?: string; payload?: CreateDirectoryItemDTO } => {
    const nombre = String(input?.nombre || '').trim();
    const especialidad = String(input?.especialidad || '').trim();
    const direccion = String(input?.direccion || '').trim();
    const categoria = String(input?.categoria || 'Gastronomía').trim();

    if (!nombre || !especialidad || !direccion) {
      return {
        error: isNew
          ? 'Completa el nombre, especialidad y dirección.'
          : 'Nombre, especialidad y dirección son obligatorios.',
      };
    }

    const { telefono, whatsapp } = normalizePhonePair(input?.telefono);
    const rangoPrecio =
      String(input?.rangoPrecio || 'S/ 15 - S/ 40').trim() || 'S/ 15 - S/ 40';
    const imagen = String(input?.imagen || '').trim();

    return {
      payload: {
        nombre,
        categoria,
        badge: categoria,
        especialidad,
        direccion,
        rangoPrecio,
        telefono,
        whatsapp,
        imagen,
      },
    };
  };

  const addNewDirectoryItem = async (
    input: Partial<DirFormState>
  ): Promise<ActionResult<DirectoryItemDTO>> => {
    const { error, payload } = buildDirectoryPayload(input, true);
    if (error || !payload) return { ok: false, error };

    const newItem: CreateDirectoryItemDTO = {
      ...payload,
      id: buildSlugId('dir', payload.nombre),
    };

    try {
      const created = await createDirectoryItem(newItem);
      const saved = normalizeDirectoryItem(created);
      setDirectoryItems((prev) => [
        saved,
        ...prev.filter((d) => d.id !== saved.id),
      ]);
      void syncPlaces();
      return { ok: true, item: saved };
    } catch (e) {
      return dbError(e);
    }
  };

  const editDirectoryItem = async (
    itemId: string,
    input: Partial<DirFormState>
  ): Promise<ActionResult> => {
    const { error, payload } = buildDirectoryPayload(input, false);
    if (error || !payload) return { ok: false, error };

    try {
      const updated = await updateDirectoryItem(itemId, payload);
      setDirectoryItems((prev) =>
        prev.map((d) =>
          d.id === itemId
            ? normalizeDirectoryItem({ ...d, ...payload, ...(updated || {}) })
            : d
        )
      );
      void syncPlaces();
      return { ok: true };
    } catch (e) {
      return dbError(e);
    }
  };

  const removeDirectoryItem = async (itemId: string): Promise<ActionResult> => {
    try {
      await deleteDirectoryItem(itemId);
    } catch (e) {
      return dbError(e);
    }
    deletedDirIdsRef.current.add(itemId);
    setDirectoryItems((prev) => prev.filter((d) => d.id !== itemId));
    return { ok: true };
  };

  const rateDirectoryItem = async (
    itemId: string,
    stars: number
  ): Promise<void> => {
    setDirectoryItems((prev) =>
      prev.map((d) => {
        if (d.id !== itemId) return d;
        const count = Number(d.resenasCount ?? 0);
        const prevSum = Number(d.ratingSum ?? Number(d.rating || 0) * count);
        const nextCount = count + 1;
        const nextSum = prevSum + stars;
        return {
          ...d,
          resenasCount: nextCount,
          ratingSum: nextSum,
          rating: (nextSum / nextCount).toFixed(1),
        };
      })
    );
    addDirectoryReview(itemId, { rating: stars }).catch(() => {});
  };

  const buildSosPayload = (input: Partial<SosFormState>) => {
    const numero = String(input?.numero || '').trim();
    return {
      titulo: String(input?.titulo || '').trim(),
      numero,
      tel: numero.replace(/\D/g, '') || numero,
      detalle:
        String(input?.detalle || '').trim() ||
        'Atención de emergencias en Celendín',
    };
  };

  const SOS_REQUIRED_ERROR: ActionResult<never> = {
    ok: false,
    error: 'El nombre de la institución y el teléfono son obligatorios.',
  };

  const addEmergencyNumber = async (
    input: Partial<SosFormState>
  ): Promise<ActionResult<EmergencyNumberDTO>> => {
    const payload = buildSosPayload(input);
    if (!payload.titulo || !payload.numero) return SOS_REQUIRED_ERROR;
    try {
      const created = await emergenciesApi.create({
        ...payload,
        id: buildSlugId('sos', payload.titulo),
      });
      setEmergencyNumbers((prev) => [...prev, created]);
      return { ok: true, item: created };
    } catch (e) {
      return dbError(e);
    }
  };

  const editEmergencyNumber = async (
    id: string,
    input: Partial<SosFormState>
  ): Promise<ActionResult> => {
    const payload = buildSosPayload(input);
    if (!payload.titulo || !payload.numero) return SOS_REQUIRED_ERROR;
    try {
      const updated = await emergenciesApi.update(id, payload);
      setEmergencyNumbers((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...updated } : item))
      );
      return { ok: true };
    } catch (e) {
      return dbError(e);
    }
  };

  const removeEmergencyNumber = async (id: string): Promise<ActionResult> => {
    try {
      await emergenciesApi.remove(id);
      setEmergencyNumbers((prev) => prev.filter((item) => item.id !== id));
      return { ok: true };
    } catch (e) {
      return dbError(e);
    }
  };

  const buildBusPayload = (input: Partial<BusFormState>) => ({
    tipo: (
      input?.tipo === 'combis' || input?.tipo === 'autos' ? input.tipo : 'buses'
    ) as 'buses' | 'combis' | 'autos',
    empresa: String(input?.empresa || '').trim(),
    ruta: String(input?.ruta || '').trim(),
    terminal: String(input?.terminal || '').trim(),
  });

  const BUS_REQUIRED_ERROR: ActionResult<never> = {
    ok: false,
    error: 'Completa el nombre de la agencia, ruta y dirección.',
  };

  const addBusAgency = async (
    input: Partial<BusFormState>
  ): Promise<ActionResult<TransportAgencyDTO>> => {
    const payload = buildBusPayload(input);
    if (!payload.empresa || !payload.ruta || !payload.terminal) {
      return BUS_REQUIRED_ERROR;
    }
    try {
      const created = await transportApi.create({
        ...payload,
        id: buildSlugId('bus', payload.empresa),
      });
      setBusAgencies((prev) => [...prev, created]);
      return { ok: true, item: created };
    } catch (e) {
      return dbError(e);
    }
  };

  const editBusAgency = async (
    id: string,
    input: Partial<BusFormState>
  ): Promise<ActionResult> => {
    const payload = buildBusPayload(input);
    if (!payload.empresa || !payload.ruta || !payload.terminal) {
      return BUS_REQUIRED_ERROR;
    }
    try {
      const updated = await transportApi.update(id, payload);
      setBusAgencies((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...updated } : item))
      );
      return { ok: true };
    } catch (e) {
      return dbError(e);
    }
  };

  const removeBusAgency = async (id: string): Promise<ActionResult> => {
    try {
      await transportApi.remove(id);
      setBusAgencies((prev) => prev.filter((item) => item.id !== id));
      return { ok: true };
    } catch (e) {
      return dbError(e);
    }
  };

  const savedIdSet = useMemo(() => new Set(savedIds), [savedIds]);

  const savedPlaces = useMemo(
    () => places.filter((p) => savedIdSet.has(p.id)),
    [places, savedIdSet]
  );

  const isSaved = useCallback(
    (id: string) => savedIdSet.has(id),
    [savedIdSet]
  );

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
      offlineMapMeta,
      offlineMapDownloading,
      offlineMapProgress,
      offlineMapError,
      offlineMapVisible,
      offlineMapTargetPlaceId,
      openOfflineMap,
      closeOfflineMap,
      startOfflineMapDownload,
      cancelOfflineMapDownload,
      removeOfflineMap,
      weatherSyncKey,
      notifyLocationChanged,
      adminVisible,
      setAdminVisible,
      adminInitialTab,
      openAdminPanel,
      syncPlaces,
      toggleSaved,
      submitPlaceReview,
      addHomeBanner,
      editHomeBanner,
      removeHomeBanner,
      addNewPlace,
      editPlace,
      removePlace,
      addNewDirectoryItem,
      editDirectoryItem,
      removeDirectoryItem,
      rateDirectoryItem,
      addEmergencyNumber,
      editEmergencyNumber,
      removeEmergencyNumber,
      addBusAgency,
      editBusAgency,
      removeBusAgency,
      isSaved,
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
      offlineReady,
      offlineMapMeta,
      offlineMapDownloading,
      offlineMapProgress,
      offlineMapError,
      offlineMapVisible,
      offlineMapTargetPlaceId,
      openOfflineMap,
      closeOfflineMap,
      startOfflineMapDownload,
      cancelOfflineMapDownload,
      removeOfflineMap,
      weatherSyncKey,
      notifyLocationChanged,
      adminVisible,
      adminInitialTab,
      openAdminPanel,
      syncPlaces,
      isSaved,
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
