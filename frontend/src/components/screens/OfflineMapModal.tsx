import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
} from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { WebView } from 'react-native-webview';
import { Feather, Ionicons } from '@expo/vector-icons';
import { getColors } from '../styles/theme';
import { useSavedPlaces } from '../store/SavedPlacesContext';
import { localizePlace } from '../constants/i18n';
import { getPlaces } from '../services/api';
import { getPlaceImageSource, mergeWithCatalog } from '../utils/images';
import { loadOfflineCache } from '../native/offlineCache';
import PlaceImage from '../ui/PlaceImage';
import {
  openGoogleMapsArea,
  openGoogleMapsRoute,
} from '../native/externalLinks';
import {
  getCurrentUserCoordinates,
  requestLocationPermission,
} from '../native/platformPermissions';
import {
  buildOfflinePlacePins,
  fetchAndCacheCelendinStreets,
  fetchSingleRoadRoute,
  getNativeMapDirectoryUri,
  loadCachedCelendinStreets,
  loadCachedRoadRoutes,
  prepareNativeOfflineMapFile,
  saveCachedRoadRoute,
} from '../native/offlineMapStorage';
import {
  CELENDIN_CENTER,
  OFFLINE_RADIUS_PRESETS,
  bearingToCardinal,
  buildSpokenStartAnnouncement,
  buildSpokenStepAnnouncement,
  checkWrongWayOnStreet,
  computeBearingDegrees,
  computeTouristZoneViewport,
  estimateRemainingMinutes,
  fetchOsrmCarRouteSummary,
  findNearestDrivableStreetHint,
  formatArrivalClock,
  formatDistanceLabel,
  formatDurationCompact,
  formatDurationLong,
  formatManeuverInstruction,
  formatSpokenDistance,
  geocodePlaceByQuery,
  haversineDistanceKm,
  projectPointOntoRoute,
  resolvePlaceCoordinates,
  type GeoPoint,
} from '../utils/offlineMapMath';
import {
  speakNavigationGuidance,
  stopVoiceGuidance,
} from '../native/voiceGuidance';
import { isMapLibreNativeAvailable } from '../native/mapLibreOffline';
import OfflineMapLibreCanvas, {
  type OfflineMapLibreCanvasHandle,
} from './OfflineMapLibreCanvas';
import SettingsBottomSheet from './settings/SettingsBottomSheet';
import type {
  CachedRoadRoute,
  OfflineMapRadiusKm,
  OfflineMapStyleId,
  OfflineStreetWay,
} from '../types/models';

const ARRIVAL_THRESHOLD_KM = 0.08; // 80 metros
const OFFLINE_MAP_PLACES_CACHE_KEY = '@celendin_explore_offline_map_places_v1';
const RESOLVED_COORDS_CACHE_KEY = '@celendin_explore_resolved_coords_v2';

function OfflineMapContent() {
  const insets = useSafeAreaInsets();
  const {
    places,
    darkMode,
    language,
    offlineMapMeta,
    offlineMapDownloading,
    offlineMapProgress,
    offlineMapError,
    offlineMapVisible,
    offlineMapTargetPlaceId,
    closeOfflineMap,
    syncPlaces,
    startOfflineMapDownload,
    cancelOfflineMapDownload,
    removeOfflineMap,
    notifyLocationChanged,
  } = useSavedPlaces();

  const C = getColors(darkMode);
  const isEn = language === 'en';
  const [syncedPlaces, setSyncedPlaces] = useState(places);
  const [resolvedCoordsMap, setResolvedCoordsMap] = useState<
    Record<string, GeoPoint>
  >({});

  useEffect(() => {
    setSyncedPlaces(places);
    if (places.length > 0) {
      void AsyncStorage.setItem(
        OFFLINE_MAP_PLACES_CACHE_KEY,
        JSON.stringify(places)
      ).catch(() => {});
    }
  }, [places]);

  useEffect(() => {
    void AsyncStorage.getItem(RESOLVED_COORDS_CACHE_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw) as Record<string, GeoPoint> | null;
        if (parsed && typeof parsed === 'object') {
          setResolvedCoordsMap(parsed);
        }
      })
      .catch(() => {});
  }, []);

  // Geocodifica automáticamente en segundo plano lugares de MongoDB que aún no tengan lat/lng guardados
  useEffect(() => {
    let active = true;
    const missing = syncedPlaces.filter(
      (p) => !resolvePlaceCoordinates(p) && !resolvedCoordsMap[p.id]
    );
    if (missing.length === 0) return undefined;

    void (async () => {
      const additions: Record<string, GeoPoint> = {};
      for (const p of missing) {
        if (!active) return;
        const query =
          p.mapsQuery?.trim() ||
          [p.nombre, p.ubicacion, 'Celendín, Cajamarca, Perú']
            .filter(Boolean)
            .join(', ');
        const pt = await geocodePlaceByQuery(query);
        if (pt) {
          additions[p.id] = pt;
        }
      }
      if (active && Object.keys(additions).length > 0) {
        setResolvedCoordsMap((prev) => {
          const next = { ...prev, ...additions };
          void AsyncStorage.setItem(
            RESOLVED_COORDS_CACHE_KEY,
            JSON.stringify(next)
          ).catch(() => {});
          return next;
        });
      }
    })();

    return () => {
      active = false;
    };
  }, [syncedPlaces, resolvedCoordsMap]);

  // Estrategia Cache-First con AsyncStorage + API al abrir el Mapa Offline o enfocar pantalla
  const syncOfflinePlacesCacheFirst = useCallback(async () => {
    // 1. Lectura inmediata desde AsyncStorage solo si el contexto aún está vacío (inicio offline)
    if (places.length === 0) {
      try {
        const rawLocal = await AsyncStorage.getItem(OFFLINE_MAP_PLACES_CACHE_KEY);
        if (rawLocal) {
          const parsed = JSON.parse(rawLocal);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setSyncedPlaces(parsed);
          }
        } else {
          const cachedCatalog = await loadOfflineCache();
          if (cachedCatalog?.places?.length) {
            setSyncedPlaces(cachedCatalog.places);
          }
        }
      } catch {
        // Ignora error de caché local
      }
    }

    // 2. Si hay conexión, consulta la API y guarda la lista actualizada en AsyncStorage
    try {
      const remote = await getPlaces();
      if (Array.isArray(remote)) {
        const normalizedRemote = mergeWithCatalog(remote, []);
        setSyncedPlaces(normalizedRemote);
        await AsyncStorage.setItem(
          OFFLINE_MAP_PLACES_CACHE_KEY,
          JSON.stringify(normalizedRemote)
        );
      }
      void syncPlaces(true);
    } catch {
      // Sin internet: conserva la lista más reciente en memoria / AsyncStorage
    }
  }, [places.length, syncPlaces]);

  useFocusEffect(
    useCallback(() => {
      void syncOfflinePlacesCacheFirst();
    }, [syncOfflinePlacesCacheFirst])
  );

  useEffect(() => {
    if (offlineMapVisible) {
      void syncOfflinePlacesCacheFirst();
    }
  }, [offlineMapVisible, syncOfflinePlacesCacheFirst]);

  const localizedPlaces = useMemo(
    () => syncedPlaces.map((p) => localizePlace(p, language)),
    [syncedPlaces, language]
  );

  const [selectedRadius, setSelectedRadius] = useState<OfflineMapRadiusKm>(
    offlineMapMeta?.radiusKm || 25
  );
  const [selectedStyle, setSelectedStyle] = useState<OfflineMapStyleId>(
    offlineMapMeta?.styleId || 'esri_streets'
  );
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(
    offlineMapTargetPlaceId || null
  );

  // Mismo arreglo filtrado por radio (15 km, 25 km, 35 km) para marcadores y tarjetitas inferiores
  // Incluye siempre el destino recién creado o seleccionado para que ningún registro de BD se oculte
  const pins = useMemo(() => {
    const allPins = buildOfflinePlacePins(localizedPlaces, resolvedCoordsMap);
    return allPins.filter(
      (pin) =>
        !pin.hasExactCoords ||
        pin.id === selectedPlaceId ||
        pin.id === offlineMapTargetPlaceId ||
        haversineDistanceKm(CELENDIN_CENTER, pin) <= selectedRadius
    );
  }, [
    localizedPlaces,
    resolvedCoordsMap,
    selectedRadius,
    selectedPlaceId,
    offlineMapTargetPlaceId,
  ]);

  const zoneViewport = useMemo(
    () => computeTouristZoneViewport(pins),
    [pins]
  );

  const [osrmSummary, setOsrmSummary] = useState<{
    placeId: string;
    distanceKm: number;
    durationMinutes: number;
  } | null>(null);
  const [userCoords, setUserCoords] = useState<GeoPoint | null>(null);
  const [userHeading, setUserHeading] = useState<number | null>(null);
  const [userSpeedMps, setUserSpeedMps] = useState<number | null>(null);
  const [locLoading, setLocLoading] = useState(false);
  const [mapSource, setMapSource] = useState<string | null>(null);
  const [gmapsGuideVisible, setGmapsGuideVisible] = useState(false);

  const [cachedRoutes, setCachedRoutes] = useState<
    Record<string, CachedRoadRoute>
  >({});
  const [streetWays, setStreetWays] = useState<OfflineStreetWay[]>([]);
  const [showTrafficDirections, setShowTrafficDirections] = useState(true);
  const [navActive, setNavActive] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);

  const mapLibreRef = useRef<OfflineMapLibreCanvasHandle | null>(null);
  const useMapLibre = useMemo(() => isMapLibreNativeAvailable(), []);
  const webViewRef = useRef<ComponentRef<typeof WebView> | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const pinsScrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const pinChipXRef = useRef<Record<string, number>>({});
  const watchSubRef = useRef<Location.LocationSubscription | null>(null);
  const webWatchIdRef = useRef<number | null>(null);
  const lastSpokenKeyRef = useRef<string | null>(null);
  const lastDirectMilestoneKmRef = useRef<number | null>(null);
  const lastWrongWayAlertAtRef = useRef<number>(0);
  const spokenArrivalRef = useRef(false);

  useEffect(() => {
    if (offlineMapTargetPlaceId) {
      setSelectedPlaceId(offlineMapTargetPlaceId);
      setArrived(false);
    }
  }, [offlineMapTargetPlaceId]);

  // Desplaza automáticamente la cintita inferior hasta la tarjetita del lugar activo
  useEffect(() => {
    if (!selectedPlaceId) return;
    const x = pinChipXRef.current[selectedPlaceId];
    if (typeof x === 'number') {
      pinsScrollRef.current?.scrollTo({
        x: Math.max(0, x - 20),
        animated: true,
      });
    }
  }, [selectedPlaceId, pins.length]);

  useEffect(() => {
    void loadCachedRoadRoutes().then(setCachedRoutes);
    void loadCachedCelendinStreets().then((cached) => {
      if (cached.length > 0 && cached[0].slope) {
        setStreetWays(cached);
      } else {
        void fetchAndCacheCelendinStreets().then(setStreetWays);
      }
    });
  }, [offlineMapMeta?.downloadedAt, offlineMapVisible, offlineMapTargetPlaceId]);

  const stopGpsWatch = useCallback(() => {
    if (watchSubRef.current) {
      watchSubRef.current.remove();
      watchSubRef.current = null;
    }
    if (
      Platform.OS === 'web' &&
      webWatchIdRef.current !== null &&
      typeof navigator !== 'undefined' &&
      'geolocation' in navigator
    ) {
      navigator.geolocation.clearWatch(webWatchIdRef.current);
      webWatchIdRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopGpsWatch();
      void stopVoiceGuidance();
    };
  }, [stopGpsWatch]);

  const refreshGps = useCallback(
    async (askPermission: boolean): Promise<GeoPoint | null> => {
      setLocLoading(true);
      try {
        if (askPermission) {
          const perm = await requestLocationPermission(isEn);
          if (perm.status === 'granted') {
            notifyLocationChanged();
          }
        }
        const coords = await getCurrentUserCoordinates(false);
        if (coords) {
          const pt = {
            latitude: coords.latitude,
            longitude: coords.longitude,
          };
          setUserCoords(pt);
          return pt;
        }
        return null;
      } finally {
        setLocLoading(false);
      }
    },
    [isEn, notifyLocationChanged]
  );

  useEffect(() => {
    void refreshGps(false);
  }, [refreshGps]);

  const selectedPin = useMemo(
    () =>
      selectedPlaceId
        ? pins.find((p) => p.id === selectedPlaceId) || null
        : null,
    [pins, selectedPlaceId]
  );

  const selectedPlaceObj = useMemo(
    () =>
      selectedPin
        ? localizedPlaces.find((p) => p.id === selectedPin.id) || null
        : null,
    [localizedPlaces, selectedPin]
  );

  const rawCachedRoute = selectedPin ? cachedRoutes[selectedPin.id] : undefined;
  const activeRoadRoute = useMemo(() => {
    if (!selectedPin || !rawCachedRoute?.coordinates?.length) return undefined;
    const endCoord =
      rawCachedRoute.coordinates[rawCachedRoute.coordinates.length - 1];
    const destMismatchKm = haversineDistanceKm(
      { latitude: endCoord[0], longitude: endCoord[1] },
      selectedPin
    );
    return destMismatchKm <= 0.25 ? rawCachedRoute : undefined;
  }, [selectedPin, rawCachedRoute]);

  // Consulta OSRM / Valhalla cuando hay internet y actualiza la ruta si el destino cambió o no está en caché
  useEffect(() => {
    if (!selectedPin) {
      setOsrmSummary(null);
      return;
    }
    let active = true;
    const origin = userCoords || CELENDIN_CENTER;
    void fetchOsrmCarRouteSummary(origin, selectedPin).then((res) => {
      if (active && res) {
        setOsrmSummary({
          placeId: selectedPin.id,
          distanceKm: res.distanceKm,
          durationMinutes: res.durationMinutes,
        });
      }
    });
    if (!activeRoadRoute && selectedPin.hasExactCoords) {
      void fetchSingleRoadRoute(origin, selectedPin.id, selectedPin, isEn).then(
        async (fresh) => {
          if (active && fresh) {
            const updated = await saveCachedRoadRoute(fresh);
            if (active) setCachedRoutes(updated);
          }
        }
      );
    }
    return () => {
      active = false;
    };
  }, [
    selectedPin?.id,
    selectedPin?.latitude,
    selectedPin?.longitude,
    selectedPin?.hasExactCoords,
    activeRoadRoute,
    userCoords?.latitude,
    userCoords?.longitude,
    isEn,
  ]);

  const routeMetrics = useMemo(() => {
    if (!selectedPin) return null;
    const origin = userCoords || CELENDIN_CENTER;
    const projection = projectPointOntoRoute(
      origin,
      activeRoadRoute?.coordinates,
      selectedPin
    );
    const hasRoadPolyline = Boolean(activeRoadRoute?.coordinates?.length);
    const matchingOsrm =
      osrmSummary && osrmSummary.placeId === selectedPin.id ? osrmSummary : null;

    const distKm = hasRoadPolyline
      ? projection.remainingKm
      : matchingOsrm
      ? matchingOsrm.distanceKm
      : projection.remainingKm * 1.45;

    const bearing = computeBearingDegrees(origin, selectedPin);
    const cardinal = bearingToCardinal(bearing, isEn);

    const etaMins =
      !navActive && matchingOsrm
        ? matchingOsrm.durationMinutes
        : estimateRemainingMinutes(
            projection.remainingKm,
            userSpeedMps,
            activeRoadRoute?.durationSeconds,
            activeRoadRoute?.distanceMeters,
            hasRoadPolyline
          );
    const speedKmh =
      userSpeedMps != null &&
      Number.isFinite(userSpeedMps) &&
      userSpeedMps > 0.8
        ? Math.round(userSpeedMps * 3.6)
        : null;

    // Próximo giro si existe ruta vial guardada, o guía por calle transitable cercana
    const streetHint = !hasRoadPolyline
      ? findNearestDrivableStreetHint(origin, selectedPin, streetWays, isEn)
      : null;
    let instructionText =
      streetHint ||
      (isEn
        ? `Head ${cardinal} toward ${selectedPin.nombre}`
        : `Dirígete al ${cardinal} hacia ${selectedPin.nombre}`);
    let stepDistKm = distKm;
    let stepDistLabel = formatDistanceLabel(distKm);
    let stepKey = `direct_${selectedPin.id}`;
    let nextTurnPoint: GeoPoint | null = null;

    if (activeRoadRoute?.steps && activeRoadRoute.steps.length > 1) {
      let bestStepIdx = 0;
      let minStepDist = Infinity;
      for (let i = 0; i < activeRoadRoute.steps.length; i++) {
        const st = activeRoadRoute.steps[i];
        const d = haversineDistanceKm(projection.snappedPoint, st);
        if (d < minStepDist) {
          minStepDist = d;
          bestStepIdx = i;
        }
      }
      const nextIdx = Math.min(
        activeRoadRoute.steps.length - 1,
        minStepDist < 0.06 ? bestStepIdx + 1 : bestStepIdx
      );
      const nextStep = activeRoadRoute.steps[nextIdx];
      if (nextStep) {
        stepDistKm = haversineDistanceKm(projection.snappedPoint, nextStep);
        stepDistLabel = formatDistanceLabel(stepDistKm);
        instructionText =
          nextStep.verbalInstruction?.trim() ||
          formatManeuverInstruction(
            nextStep.maneuverType,
            nextStep.maneuverModifier,
            nextStep.roadName,
            isEn
          );
        stepKey = `step_${selectedPin.id}_${nextIdx}`;
        nextTurnPoint = {
          latitude: nextStep.latitude,
          longitude: nextStep.longitude,
        };
      }
    }

    return {
      distKm,
      distLabel: formatDistanceLabel(distKm),
      etaMins,
      etaLabel: formatDurationCompact(etaMins, isEn),
      etaLongLabel: formatDurationLong(etaMins, isEn),
      arrivalClock: formatArrivalClock(etaMins),
      speedKmh,
      cardinal,
      bearing: Math.round(bearing),
      hasRoadRoute: hasRoadPolyline,
      instructionText,
      stepDistKm,
      stepDistLabel,
      stepKey,
      snappedRoutePoint: projection.snappedPoint,
      snappedSegmentIndex: projection.segmentIndex,
      progressRatio: projection.progressRatio,
      nextTurnPoint,
    };
  }, [
    selectedPin,
    userCoords,
    activeRoadRoute,
    osrmSummary,
    streetWays,
    navActive,
    userSpeedMps,
    isEn,
  ]);

  const wrongWayStatus = useMemo(() => {
    if (!navActive || !userCoords || (userSpeedMps ?? 0) < 1.5) return null;
    return checkWrongWayOnStreet(userCoords, userHeading, streetWays);
  }, [navActive, userCoords, userHeading, userSpeedMps, streetWays]);

  useEffect(() => {
    if (!wrongWayStatus?.wrongWay) return;
    const now = Date.now();
    if (now - lastWrongWayAlertAtRef.current < 18000) return;
    lastWrongWayAlertAtRef.current = now;
    const msg = isEn
      ? `Warning, you are driving the wrong way on ${wrongWayStatus.streetName}. Turn onto a legal street.`
      : `Atención, estás circulando en contra por ${wrongWayStatus.streetName}. Toma una vía en sentido permitido.`;
    void speakNavigationGuidance(msg, language, voiceMuted);
  }, [wrongWayStatus, isEn, language, voiceMuted]);

  // Inicializa el mapa HTML una sola vez por tema / descarga (solo fallback Web / Expo Go)
  useEffect(() => {
    if (useMapLibre) return;
    let active = true;
    (async () => {
      const src = await prepareNativeOfflineMapFile({
        pins,
        selectedPlaceId,
        userLocation: userCoords,
        userHeading,
        routeCoordinates: activeRoadRoute?.coordinates ?? null,
        snappedRoutePoint: routeMetrics?.snappedRoutePoint ?? null,
        snappedSegmentIndex: routeMetrics?.snappedSegmentIndex ?? 0,
        nextTurnPoint: routeMetrics?.nextTurnPoint ?? null,
        streets: streetWays,
        showTrafficDirections,
        styleId: selectedStyle,
        navActive,
        darkMode,
        isEn,
        preferLocalTiles: Boolean(offlineMapMeta?.downloaded),
      });
      if (active) setMapSource(src);
    })();
    return () => {
      active = false;
    };
    // Solo regenerar HTML al cambiar el catálogo, tema, estilo o descarga del mapa
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pins, darkMode, isEn, offlineMapMeta?.downloaded, selectedStyle]);

  const pushLiveStateToMap = useCallback(
    (extra?: { centerOnUser?: boolean; centerOnPlaceId?: string }) => {
      if (useMapLibre) {
        if (extra?.centerOnUser && userCoords) {
          mapLibreRef.current?.flyToPoint(userCoords, 15.5);
        } else if (extra?.centerOnPlaceId) {
          const target = pins.find((p) => p.id === extra.centerOnPlaceId);
          if (target) {
            mapLibreRef.current?.flyToPoint(target, 15);
          }
        }
        return;
      }

      const payload = {
        pins,
        selectedPlaceId,
        userLocation: userCoords,
        userHeading,
        routeCoordinates: activeRoadRoute?.coordinates ?? null,
        snappedRoutePoint: routeMetrics?.snappedRoutePoint ?? null,
        snappedSegmentIndex: routeMetrics?.snappedSegmentIndex ?? 0,
        nextTurnPoint: routeMetrics?.nextTurnPoint ?? null,
        streets: streetWays,
        showTrafficDirections,
        styleId: selectedStyle,
        navActive,
        ...extra,
      };

      if (Platform.OS === 'web') {
        iframeRef.current?.contentWindow?.postMessage(
          JSON.stringify({ type: 'liveNavState', payload }),
          '*'
        );
      } else if (webViewRef.current) {
        const js = `window.__updateLiveNavState && window.__updateLiveNavState(${JSON.stringify(
          payload
        )}); true;`;
        webViewRef.current.injectJavaScript(js);
      }
    },
    [
      pins,
      selectedPlaceId,
      userCoords,
      userHeading,
      activeRoadRoute?.coordinates,
      routeMetrics?.snappedRoutePoint,
      routeMetrics?.snappedSegmentIndex,
      routeMetrics?.nextTurnPoint,
      streetWays,
      showTrafficDirections,
      selectedStyle,
      navActive,
      useMapLibre,
    ]
  );

  useEffect(() => {
    pushLiveStateToMap();
  }, [pushLiveStateToMap]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const handler = (event: MessageEvent) => {
      try {
        const data =
          typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (data?.type === 'selectPlace' && data.placeId) {
          setSelectedPlaceId(String(data.placeId));
          setArrived(false);
        }
      } catch {
        // Ignore unrelated messages
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, []);

  // Detectar llegada al destino en tiempo real (< 80 m) y anunciar por voz
  useEffect(() => {
    if (
      navActive &&
      userCoords &&
      routeMetrics &&
      routeMetrics.distKm <= ARRIVAL_THRESHOLD_KM
    ) {
      setArrived(true);
      if (!spokenArrivalRef.current && selectedPin) {
        spokenArrivalRef.current = true;
        const arrivalMsg = isEn
          ? `You have arrived at your destination, ${selectedPin.nombre}.`
          : `Has llegado a tu destino, ${selectedPin.nombre}.`;
        void speakNavigationGuidance(arrivalMsg, language, voiceMuted);
      }
    }
  }, [navActive, userCoords, routeMetrics, selectedPin, isEn, language, voiceMuted]);

  // Anuncios automáticos de voz estilo asistente conforme avanza el vehículo
  useEffect(() => {
    if (!navActive || arrived || !routeMetrics || !selectedPin) return;

    if (routeMetrics.hasRoadRoute) {
      const metersToTurn = Math.round(routeMetrics.stepDistKm * 1000);
      const tier =
        metersToTurn <= 65
          ? 'now'
          : metersToTurn <= 400
          ? 'near'
          : null;
      if (!tier) return;

      const announceId = `${routeMetrics.stepKey}_${tier}`;
      if (lastSpokenKeyRef.current === announceId) return;
      lastSpokenKeyRef.current = announceId;

      const phrase = buildSpokenStepAnnouncement({
        stepDistKm: routeMetrics.stepDistKm,
        instruction: routeMetrics.instructionText,
        isEn,
      });
      void speakNavigationGuidance(phrase, language, voiceMuted);
    } else if (userCoords) {
      const prevMilestone = lastDirectMilestoneKmRef.current;
      if (
        prevMilestone !== null &&
        prevMilestone - routeMetrics.distKm >= 0.45 &&
        routeMetrics.distKm > 0.12
      ) {
        lastDirectMilestoneKmRef.current = routeMetrics.distKm;
        const distWord = formatSpokenDistance(routeMetrics.distKm, isEn);
        const phrase = isEn
          ? `Continue toward ${selectedPin.nombre}. ${distWord} remaining.`
          : `Continúa hacia ${selectedPin.nombre}. Faltan ${distWord}.`;
        void speakNavigationGuidance(phrase, language, voiceMuted);
      }
    }
  }, [
    navActive,
    arrived,
    routeMetrics,
    selectedPin,
    userCoords,
    isEn,
    language,
    voiceMuted,
  ]);

  const startNavigation = async () => {
    if (!selectedPin) return;

    const perm = await requestLocationPermission(isEn);
    if (perm.status !== 'granted') {
      Alert.alert(
        isEn ? 'GPS Required' : 'Activa tu ubicación',
        isEn
          ? 'Allow location access to track your vehicle in real time offline.'
          : 'Permite el acceso al GPS para seguir tu vehículo en tiempo real sin internet.'
      );
      return;
    }
    notifyLocationChanged();

    const currentPt = (await refreshGps(false)) || userCoords || CELENDIN_CENTER;
    setArrived(false);
    setNavActive(true);
    spokenArrivalRef.current = false;
    lastSpokenKeyRef.current = null;
    lastDirectMilestoneKmRef.current = haversineDistanceKm(currentPt, selectedPin);

    let routeForSpeech = activeRoadRoute;
    const isStaleOrigin =
      !routeForSpeech?.coordinates?.length ||
      haversineDistanceKm(currentPt, {
        latitude: routeForSpeech.coordinates[0][0],
        longitude: routeForSpeech.coordinates[0][1],
      }) > 0.12;

    const fetchArgs = [currentPt, selectedPin.id, selectedPin, isEn] as const;
    if (!isStaleOrigin && routeForSpeech) {
      // Actualiza en segundo plano si hay conexión, sin demorar el inicio por voz
      void fetchSingleRoadRoute(...fetchArgs).then(
        async (fresh) => {
          if (fresh) {
            const updated = await saveCachedRoadRoute(fresh);
            setCachedRoutes(updated);
          }
        }
      );
    } else {
      const quickRoute = await Promise.race([
        fetchSingleRoadRoute(...fetchArgs),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 2200)),
      ]);
      if (quickRoute) {
        routeForSpeech = quickRoute;
        const updated = await saveCachedRoadRoute(quickRoute);
        setCachedRoutes(updated);
      }
    }

    const startProjection = projectPointOntoRoute(
      currentPt,
      routeForSpeech?.coordinates,
      selectedPin
    );
    const hasRoadPoly = Boolean(routeForSpeech?.coordinates?.length);
    const startDistKm = hasRoadPoly
      ? startProjection.remainingKm
      : startProjection.remainingKm * 1.45;
    const startEtaMins = estimateRemainingMinutes(
      startProjection.remainingKm,
      userSpeedMps,
      routeForSpeech?.durationSeconds,
      routeForSpeech?.distanceMeters,
      hasRoadPoly
    );
    const startBearing = computeBearingDegrees(currentPt, selectedPin);
    const startCardinal = bearingToCardinal(startBearing, isEn);
    const firstStep =
      routeForSpeech?.steps?.[1] || routeForSpeech?.steps?.[0];
    const startHint = !Boolean(routeForSpeech?.coordinates?.length)
      ? findNearestDrivableStreetHint(currentPt, selectedPin, streetWays, isEn)
      : null;
    const firstInstruction = firstStep
      ? formatManeuverInstruction(
          firstStep.maneuverType,
          firstStep.maneuverModifier,
          firstStep.roadName,
          isEn
        )
      : startHint || undefined;

    const startSpeech = buildSpokenStartAnnouncement({
      destinationName: selectedPin.nombre,
      distKm: startDistKm,
      etaMins: startEtaMins,
      cardinal: startCardinal,
      firstInstruction,
      hasRoadRoute: Boolean(
        routeForSpeech?.coordinates?.length || firstInstruction
      ),
      isEn,
    });
    void speakNavigationGuidance(startSpeech, language, voiceMuted);

    stopGpsWatch();
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      webWatchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          setUserCoords({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          });
          setUserHeading(
            pos.coords.heading != null && Number.isFinite(pos.coords.heading)
              ? pos.coords.heading
              : null
          );
          setUserSpeedMps(
            pos.coords.speed != null && Number.isFinite(pos.coords.speed)
              ? pos.coords.speed
              : null
          );
        },
        () => {},
        { enableHighAccuracy: true, maximumAge: 2000, timeout: 10000 }
      );
    } else {
      try {
        watchSubRef.current = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.BestForNavigation,
            timeInterval: 2000,
            distanceInterval: 8,
          },
          (loc) => {
            setUserCoords({
              latitude: loc.coords.latitude,
              longitude: loc.coords.longitude,
            });
            setUserHeading(
              loc.coords.heading != null && loc.coords.heading >= 0
                ? loc.coords.heading
                : null
            );
            setUserSpeedMps(
              loc.coords.speed != null && loc.coords.speed >= 0
                ? loc.coords.speed
                : null
            );
          }
        );
      } catch {
        // Fallback already has currentPt
      }
    }

    pushLiveStateToMap({ centerOnUser: true });
  };

  const stopNavigation = useCallback(() => {
    stopGpsWatch();
    void stopVoiceGuidance();
    setNavActive(false);
    setArrived(false);
    setUserSpeedMps(null);
    lastSpokenKeyRef.current = null;
    spokenArrivalRef.current = false;
  }, [stopGpsWatch]);

  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 4 : 16
  );
  const bottomPad = Math.max(insets.bottom, 16);

  const progressRatio =
    offlineMapProgress && offlineMapProgress.total > 0
      ? Math.min(1, offlineMapProgress.completed / offlineMapProgress.total)
      : 0;

  const sizeMb = offlineMapMeta
    ? (offlineMapMeta.downloadedBytes / (1024 * 1024)).toFixed(1)
    : '0.0';

  const handleDeleteMap = () => {
    Alert.alert(
      isEn ? 'Remove Offline Map' : 'Eliminar mapa offline',
      isEn
        ? 'Remove downloaded map tiles and cached routes from this phone?'
        : '¿Eliminar los cuadrantes y rutas guardadas de este teléfono?',
      [
        { text: isEn ? 'Cancel' : 'Cancelar', style: 'cancel' },
        {
          text: isEn ? 'Delete' : 'Eliminar',
          style: 'destructive',
          onPress: () => {
            void removeOfflineMap();
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: C.background }]}>
      <StatusBar barStyle="light-content" />
      <View style={[styles.notchBar, { height: topInset }]} />

      <View
        style={[
          styles.header,
          {
            backgroundColor: darkMode ? '#0A1511' : C.card,
            borderBottomColor: C.border,
          },
        ]}
      >
        <Pressable
          onPress={() => {
            stopNavigation();
            closeOfflineMap();
          }}
          hitSlop={10}
          style={({ pressed }) => [
            styles.backBtn,
            {
              backgroundColor: darkMode ? '#0E4B37' : C.primarySoft,
              borderColor: darkMode
                ? 'rgba(52, 211, 153, 0.28)'
                : 'rgba(15, 92, 65, 0.16)',
            },
            pressed && { opacity: 0.8 },
          ]}
        >
          <Feather
            name="arrow-left"
            size={19}
            color={darkMode ? '#34D399' : C.primary}
          />
        </Pressable>

        <View style={styles.headerTextCol}>
          <Text style={[styles.headerTitle, { color: C.text }]}>
            {navActive && selectedPin
              ? selectedPin.nombre
              : isEn
              ? 'Celendín Offline Map'
              : 'Mapa Offline'}
          </Text>
          <Text style={[styles.headerSub, { color: C.textSecondary }]}>
            {navActive
              ? isEn
                ? 'Offline vehicle navigation active'
                : 'Navegación vehicular en vivo (sin internet)'
              : offlineMapMeta?.downloaded
              ? isEn
                ? `Saved · ${offlineMapMeta.radiusKm} km (${sizeMb} MB)`
                : `Guardado · ${offlineMapMeta.radiusKm} km (${sizeMb} MB)`
              : isEn
              ? 'Select radius & download for offline travel'
              : 'Descarga la zona para viajar sin internet'}
          </Text>
        </View>

        <Pressable
          onPress={() => {
            const nextMuted = !voiceMuted;
            setVoiceMuted(nextMuted);
            if (nextMuted) {
              void stopVoiceGuidance();
            } else if (navActive && routeMetrics) {
              const phrase = buildSpokenStepAnnouncement({
                stepDistKm: routeMetrics.stepDistKm,
                instruction: routeMetrics.instructionText,
                isEn,
              });
              void speakNavigationGuidance(phrase, language, false);
            }
          }}
          accessibilityLabel={
            voiceMuted
              ? isEn
                ? 'Unmute voice assistant'
                : 'Activar voz del asistente'
              : isEn
              ? 'Mute voice assistant'
              : 'Silenciar voz del asistente'
          }
          style={({ pressed }) => [
            styles.gpsBtn,
            {
              backgroundColor: !voiceMuted
                ? '#0E4B37'
                : darkMode
                ? '#15221D'
                : '#E5E7EB',
              borderColor: !voiceMuted
                ? 'rgba(52, 211, 153, 0.35)'
                : C.border,
            },
            pressed && { opacity: 0.8 },
          ]}
        >
          <Feather
            name={voiceMuted ? 'volume-x' : 'volume-2'}
            size={17}
            color={!voiceMuted ? '#34D399' : C.textSecondary}
          />
        </Pressable>

        <Pressable
          onPress={() => {
            void refreshGps(true).then((pt) => {
              if (pt) pushLiveStateToMap({ centerOnUser: true });
            });
          }}
          style={({ pressed }) => [
            styles.gpsBtn,
            {
              backgroundColor: userCoords
                ? '#0E4B37'
                : darkMode
                ? '#15221D'
                : '#E5E7EB',
              borderColor: userCoords
                ? 'rgba(52, 211, 153, 0.35)'
                : C.border,
            },
            pressed && { opacity: 0.8 },
          ]}
        >
          {locLoading ? (
            <ActivityIndicator size="small" color="#34D399" />
          ) : (
            <Feather
              name="crosshair"
              size={17}
              color={userCoords ? '#34D399' : C.textSecondary}
            />
          )}
        </Pressable>
      </View>

      {/* Banner superior durante conducción o panel compacto de descarga */}
      {navActive && routeMetrics ? (
        <View
          style={[
            styles.navHudBanner,
            {
              backgroundColor: wrongWayStatus?.wrongWay
                ? '#BE123C'
                : arrived
                ? '#107C53'
                : '#0E4B37',
              borderBottomColor: wrongWayStatus?.wrongWay
                ? 'rgba(251, 113, 133, 0.5)'
                : 'rgba(52, 211, 153, 0.3)',
            },
          ]}
        >
          <View style={styles.navHudIcon}>
            <Feather
              name={
                wrongWayStatus?.wrongWay
                  ? 'alert-octagon'
                  : arrived
                  ? 'check-circle'
                  : 'navigation'
              }
              size={20}
              color={wrongWayStatus?.wrongWay ? '#FFE4E6' : '#34D399'}
            />
          </View>
          <View style={styles.navHudTextCol}>
            <Text style={styles.navHudPrimary}>
              {wrongWayStatus?.wrongWay
                ? isEn
                  ? `Wrong way on ${wrongWayStatus.streetName}`
                  : `¡En contra por ${wrongWayStatus.streetName}!`
                : arrived
                ? isEn
                  ? `You have arrived at ${selectedPin?.nombre}!`
                  : `¡Has llegado a ${selectedPin?.nombre}!`
                : `${routeMetrics.stepDistLabel} · ${routeMetrics.instructionText}`}
            </Text>
            <Text style={styles.navHudSecondary}>
              {arrived
                ? isEn
                  ? 'Destination reached'
                  : 'Destino alcanzado'
                : routeMetrics.hasRoadRoute
                ? isEn
                  ? `Saved road · ${Math.round(routeMetrics.progressRatio * 100)}% completed`
                  : `Carretera guardada · ${Math.round(routeMetrics.progressRatio * 100)}% recorrido`
                : isEn
                ? 'Offline GPS compass route'
                : 'Guía GPS directa sin internet'}
            </Text>
            {routeMetrics.hasRoadRoute && (
              <View style={styles.hudProgressTrack}>
                <View
                  style={[
                    styles.hudProgressFill,
                    {
                      width: `${Math.round(
                        (arrived ? 1 : routeMetrics.progressRatio) * 100
                      )}%`,
                    },
                  ]}
                />
              </View>
            )}
          </View>
        </View>
      ) : (
        <View
          style={[
            styles.downloadCard,
            { backgroundColor: C.card, borderColor: C.border },
          ]}
        >
          <View style={styles.radiusRow}>
            {OFFLINE_RADIUS_PRESETS.map((preset) => {
              const active = selectedRadius === preset.km;
              return (
                <Pressable
                  key={preset.km}
                  disabled={offlineMapDownloading}
                  onPress={() => setSelectedRadius(preset.km)}
                  style={[
                    styles.radiusPill,
                    {
                      backgroundColor: active ? '#0F5C41' : C.cardAlt,
                      borderColor: active ? C.primaryLight : C.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.radiusPillText,
                      { color: active ? '#FFFFFF' : C.textSecondary },
                    ]}
                  >
                    {preset.km} km
                  </Text>
                </Pressable>
              );
            })}

            {offlineMapDownloading ? (
              <Pressable
                onPress={cancelOfflineMapDownload}
                style={styles.cancelDlBtn}
              >
                <Feather name="x" size={14} color="#FFFFFF" />
                <Text style={styles.dlBtnText}>
                  {isEn ? 'Cancel' : 'Cancelar'}
                </Text>
              </Pressable>
            ) : (
              <Pressable
                onPress={() => {
                  void startOfflineMapDownload(selectedRadius, selectedStyle);
                }}
                style={({ pressed }) => [
                  styles.dlBtn,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Feather name="download" size={14} color="#FFFFFF" />
                <Text style={styles.dlBtnText}>
                  {offlineMapMeta?.downloaded
                    ? isEn
                      ? 'Update'
                      : 'Actualizar'
                    : isEn
                    ? 'Download'
                    : 'Descargar'}
                </Text>
              </Pressable>
            )}

            {offlineMapMeta?.downloaded && !offlineMapDownloading && (
              <Pressable
                onPress={handleDeleteMap}
                style={[
                  styles.trashBtn,
                  { backgroundColor: C.cardAlt, borderColor: C.border },
                ]}
              >
                <Feather name="trash-2" size={15} color="#FB7185" />
              </Pressable>
            )}
          </View>

          {offlineMapDownloading && offlineMapProgress && (
            <View style={styles.progressWrap}>
              <View
                style={[
                  styles.progressTrack,
                  { backgroundColor: darkMode ? '#1A2B24' : '#E5E7EB' },
                ]}
              >
                <View
                  style={[
                    styles.progressFill,
                    { width: `${Math.round(progressRatio * 100)}%` },
                  ]}
                />
              </View>
              <Text style={[styles.progressText, { color: C.primaryLight }]}>
                {isEn
                  ? `Downloading ${offlineMapProgress.completed}/${offlineMapProgress.total} tiles`
                  : `Descargando ${offlineMapProgress.completed}/${offlineMapProgress.total} cuadrantes`}
              </Text>
            </View>
          )}

          {!!offlineMapError && (
            <Text style={styles.errorText}>{offlineMapError}</Text>
          )}

          <View style={styles.guideRow}>
            <Text style={[styles.osmNote, { color: C.textMuted, flex: 1 }]}>
              {isEn
                ? `${selectedRadius} km zone · ${pins.length} tourist spots`
                : `Zona ${selectedRadius} km · ${pins.length} lugares turísticos`}
            </Text>
            <Pressable
              onPress={() => setGmapsGuideVisible(true)}
              style={({ pressed }) => [
                styles.gmapsGuidePill,
                {
                  backgroundColor: darkMode ? '#102B21' : C.primarySoft,
                  borderColor: darkMode
                    ? 'rgba(52, 211, 153, 0.35)'
                    : 'rgba(15, 92, 65, 0.25)',
                },
                pressed && { opacity: 0.78 },
              ]}
            >
              <Feather name="map" size={11} color={C.primaryLight} />
              <Text style={[styles.gmapsGuideText, { color: C.primaryLight }]}>
                Google Maps
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* Visor Interactivo de Mapa Offline */}
      <View style={styles.mapArea}>
        {useMapLibre ? (
          <OfflineMapLibreCanvas
            ref={mapLibreRef}
            pins={pins}
            selectedPlaceId={selectedPlaceId}
            originPoint={userCoords || CELENDIN_CENTER}
            userLocation={userCoords}
            routeCoordinates={activeRoadRoute?.coordinates ?? null}
            snappedRoutePoint={routeMetrics?.snappedRoutePoint ?? null}
            snappedSegmentIndex={routeMetrics?.snappedSegmentIndex ?? 0}
            nextTurnPoint={routeMetrics?.nextTurnPoint ?? null}
            streets={streetWays}
            showTrafficDirections={showTrafficDirections}
            styleId={selectedStyle}
            navActive={navActive}
            onSelectPlace={(placeId) => {
              setSelectedPlaceId(placeId);
              setArrived(false);
            }}
          />
        ) : mapSource ? (
          Platform.OS === 'web' ? (
            <iframe
              ref={iframeRef}
              srcDoc={mapSource}
              style={{ width: '100%', height: '100%', border: 0 }}
              title="Celendín Offline Map"
            />
          ) : (
            <WebView
              ref={webViewRef}
              source={{ uri: mapSource }}
              style={styles.webView}
              originWhitelist={['*']}
              javaScriptEnabled
              domStorageEnabled
              allowFileAccess
              allowFileAccessFromFileURLs
              allowUniversalAccessFromFileURLs
              allowingReadAccessToURL={getNativeMapDirectoryUri()}
              onLoadEnd={() => pushLiveStateToMap()}
              onMessage={(event) => {
                try {
                  const data = JSON.parse(event.nativeEvent.data);
                  if (data?.type === 'selectPlace' && data.placeId) {
                    setSelectedPlaceId(String(data.placeId));
                    setArrived(false);
                  }
                } catch {
                  // Ignore malformed message
                }
              }}
            />
          )
        ) : (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color={C.primaryLight} />
          </View>
        )}

        {/* Control compacto de sentidos viales, estilo de mapa y leyenda */}
        <View style={styles.trafficOverlayWrap} pointerEvents="box-none">
          <View style={styles.mapToolbarRow}>
            <Pressable
              onPress={() => setShowTrafficDirections((v) => !v)}
              style={({ pressed }) => [
                styles.trafficToggleBtn,
                {
                  backgroundColor: showTrafficDirections
                    ? 'rgba(14, 75, 55, 0.92)'
                    : darkMode
                    ? 'rgba(15, 24, 21, 0.9)'
                    : 'rgba(255, 255, 255, 0.92)',
                  borderColor: showTrafficDirections
                    ? 'rgba(52, 211, 153, 0.45)'
                    : C.border,
                },
                pressed && { opacity: 0.8 },
              ]}
            >
              <Feather
                name="git-branch"
                size={13}
                color={showTrafficDirections ? '#34D399' : C.textSecondary}
              />
              <Text
                style={[
                  styles.trafficToggleText,
                  { color: showTrafficDirections ? '#FFFFFF' : C.text },
                ]}
              >
                {isEn ? 'Streets' : 'Sentidos'}
              </Text>
            </Pressable>

            <View
              style={[
                styles.styleSwitchWrap,
                {
                  backgroundColor: darkMode
                    ? 'rgba(10, 20, 16, 0.9)'
                    : 'rgba(255, 255, 255, 0.92)',
                  borderColor: C.border,
                },
              ]}
            >
              {(
                [
                  { id: 'esri_streets', label: isEn ? 'Streets' : 'Callejero' },
                  { id: 'esri_sat', label: isEn ? 'Sat' : 'Satélite' },
                  { id: 'osm', label: 'OSM' },
                ] as const
              ).map((opt) => {
                const active = selectedStyle === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => setSelectedStyle(opt.id)}
                    style={[
                      styles.stylePill,
                      active && { backgroundColor: '#0F5C41' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.stylePillText,
                        { color: active ? '#FFFFFF' : C.textSecondary },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {showTrafficDirections && (
            <View
              style={[
                styles.trafficLegend,
                {
                  backgroundColor: darkMode
                    ? 'rgba(10, 20, 16, 0.88)'
                    : 'rgba(255, 255, 255, 0.92)',
                  borderColor: C.border,
                },
              ]}
            >
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#10B981' }]} />
                <Text style={[styles.legendText, { color: C.textSecondary }]}>
                  {isEn ? 'Uphill ▲' : 'Subida ▲'}
                </Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#0284C7' }]} />
                <Text style={[styles.legendText, { color: C.textSecondary }]}>
                  {isEn ? 'Downhill ▼' : 'Bajada ▼'}
                </Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#F43F5E' }]} />
                <Text style={[styles.legendText, { color: C.textSecondary }]}>
                  {isEn ? 'Wrong way ✕' : 'En contra ✕'}
                </Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#D97706' }]} />
                <Text style={[styles.legendText, { color: C.textSecondary }]}>
                  {isEn ? 'Dirt' : 'Trocha'}
                </Text>
              </View>
            </View>
          )}
        </View>
      </View>

      {/* Barra Inferior: Selección de destino o HUD de Tiempo Real en Vehículo */}
      <View
        style={[
          styles.bottomSheet,
          {
            backgroundColor: C.card,
            borderTopColor: C.border,
            paddingBottom: bottomPad,
          },
        ]}
      >
        {navActive && routeMetrics ? (
          <View style={styles.liveEtaBar}>
            <View style={styles.etaMetricsRow}>
              <View style={styles.etaMetric}>
                <Text style={[styles.etaVal, { color: C.primaryLight }]}>
                  {routeMetrics.etaLabel}
                </Text>
                <Text style={[styles.etaLbl, { color: C.textMuted }]}>
                  {isEn ? 'Remaining' : 'Restante'}
                </Text>
              </View>

              <View
                style={[styles.etaDivider, { backgroundColor: C.border }]}
              />

              <View style={styles.etaMetric}>
                <Text style={[styles.etaVal, { color: C.text }]}>
                  {routeMetrics.distLabel}
                </Text>
                <Text style={[styles.etaLbl, { color: C.textMuted }]}>
                  {isEn ? 'Distance' : 'Distancia'}
                </Text>
              </View>

              <View
                style={[styles.etaDivider, { backgroundColor: C.border }]}
              />

              <View style={styles.etaMetric}>
                <Text style={[styles.etaVal, { color: C.text }]}>
                  {routeMetrics.speedKmh != null
                    ? `${routeMetrics.speedKmh} km/h`
                    : routeMetrics.arrivalClock}
                </Text>
                <Text style={[styles.etaLbl, { color: C.textMuted }]}>
                  {routeMetrics.speedKmh != null
                    ? isEn
                      ? 'Speed'
                      : 'Velocidad'
                    : isEn
                    ? 'Arrival'
                    : 'Llegada'}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={stopNavigation}
              style={({ pressed }) => [
                styles.stopNavBtn,
                pressed && { opacity: 0.85 },
              ]}
            >
              <Feather name="square" size={14} color="#FFFFFF" />
              <Text style={styles.stopNavBtnText}>
                {arrived
                  ? isEn
                    ? 'Done'
                    : 'Listo'
                  : isEn
                  ? 'Finish'
                  : 'Finalizar'}
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            <ScrollView
              ref={pinsScrollRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.pinsStrip}
            >
              {pins.map((pin) => {
                const active = selectedPin?.id === pin.id;
                return (
                  <Pressable
                    key={pin.id}
                    onLayout={(e) => {
                      pinChipXRef.current[pin.id] = e.nativeEvent.layout.x;
                      if (selectedPlaceId === pin.id) {
                        pinsScrollRef.current?.scrollTo({
                          x: Math.max(0, e.nativeEvent.layout.x - 20),
                          animated: true,
                        });
                      }
                    }}
                    onPress={() => {
                      setSelectedPlaceId(pin.id);
                      setArrived(false);
                      pushLiveStateToMap({ centerOnPlaceId: pin.id });
                    }}
                    style={[
                      styles.pinChip,
                      {
                        backgroundColor: active ? '#0F5C41' : C.cardAlt,
                        borderColor: active ? C.primaryLight : C.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.pinChipText,
                        { color: active ? '#FFFFFF' : C.textSecondary },
                      ]}
                      numberOfLines={1}
                    >
                      {pin.nombre}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {selectedPin && routeMetrics ? (
              <View style={styles.routeSummaryRow}>
                <PlaceImage
                  source={getPlaceImageSource(selectedPlaceObj)}
                  style={styles.destThumb}
                  placeholderStyle={[
                    styles.destThumb,
                    styles.destThumbPlaceholder,
                    { backgroundColor: C.cardAlt, borderColor: C.border },
                  ]}
                  iconSize={20}
                  mutedColor={C.textMuted}
                />
                <View style={styles.routeInfoCol}>
                  <Text
                    style={[styles.destTitle, { color: C.text }]}
                    numberOfLines={1}
                  >
                    {selectedPin.nombre}
                  </Text>
                  <Text
                    style={[styles.destMeta, { color: C.primaryLight }]}
                    numberOfLines={1}
                  >
                    {routeMetrics.distLabel} · ~{routeMetrics.etaLongLabel}{' '}
                    {isEn ? 'by car' : 'en carro'}
                  </Text>
                  <Text
                    style={[styles.destDbMeta, { color: C.textSecondary }]}
                    numberOfLines={1}
                  >
                    {[
                      selectedPin.direccionCorta,
                      selectedPin.altitudTexto,
                      selectedPin.precioTexto,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                </View>

                <Pressable
                  onPress={() => {
                    void startNavigation();
                  }}
                  style={({ pressed }) => [
                    styles.startNavBtn,
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  <Ionicons name="navigate" size={16} color="#FFFFFF" />
                  <Text style={styles.startNavBtnText}>
                    {isEn ? 'Start' : 'Iniciar'}
                  </Text>
                </Pressable>

                {selectedPlaceObj && (
                  <Pressable
                    onPress={() => openGoogleMapsRoute(selectedPlaceObj)}
                    accessibilityLabel="Google Maps"
                    style={({ pressed }) => [
                      styles.gmapsMiniBtn,
                      {
                        backgroundColor: C.cardAlt,
                        borderColor: C.border,
                      },
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    <Feather
                      name="external-link"
                      size={16}
                      color={C.primaryLight}
                    />
                  </Pressable>
                )}
              </View>
            ) : (
              <View style={styles.routeSummaryRow}>
                <View style={styles.routeInfoCol}>
                  <Text style={[styles.destTitle, { color: C.text }]}>
                    {isEn ? 'Choose a destination' : 'Elige un destino'}
                  </Text>
                  <Text style={[styles.originNote, { color: C.textSecondary }]}>
                    {isEn
                      ? 'Tap any pin or chip to start driving'
                      : 'Toca un atractivo arriba para iniciar la ruta'}
                  </Text>
                </View>
              </View>
            )}
          </>
        )}
      </View>

      <SettingsBottomSheet
        visible={gmapsGuideVisible}
        title={
          isEn
            ? 'Save Celendín Zone in Google Maps'
            : 'Descargar zona en Google Maps'
        }
        subtitle={
          isEn
            ? 'Official steps to keep Google Maps offline on your phone'
            : 'Pauta oficial para guardar la zona turística en Google Maps'
        }
        icon="map"
        darkMode={darkMode}
        colors={C}
        onClose={() => setGmapsGuideVisible(false)}
      >
        {[
          {
            num: '1',
            es: 'Pulsa el botón verde de abajo para abrir Google Maps ya centrado en toda la zona turística de Celendín.',
            en: 'Tap the green button below to open Google Maps centered on Celendín tourist attractions.',
          },
          {
            num: '2',
            es: 'En Google Maps, toca tu foto de perfil → "Mapas sin conexión" → "Seleccionar tu propio mapa".',
            en: 'In Google Maps, tap your profile photo → "Offline maps" → "Select your own map".',
          },
          {
            num: '3',
            es: 'Encuadra Celendín, Catarata El Cornelio y Llanguat y toca "Descargar".',
            en: 'Frame Celendín, El Cornelio Waterfall and Llanguat and tap "Download".',
          },
        ].map((step) => (
          <View
            key={step.num}
            style={[
              styles.stepRow,
              { backgroundColor: C.cardAlt, borderColor: C.border },
            ]}
          >
            <View style={styles.stepNumBadge}>
              <Text style={styles.stepNumText}>{step.num}</Text>
            </View>
            <Text style={[styles.stepText, { color: C.textSecondary }]}>
              {isEn ? step.en : step.es}
            </Text>
          </View>
        ))}

        <Pressable
          onPress={() => {
            openGoogleMapsArea(
              zoneViewport.center.latitude,
              zoneViewport.center.longitude,
              zoneViewport.zoom
            );
          }}
          style={({ pressed }) => [
            styles.openGmapsZoneBtn,
            pressed && { opacity: 0.85 },
          ]}
        >
          <Ionicons name="navigate-outline" size={17} color="#FFFFFF" />
          <Text style={styles.openGmapsZoneBtnText}>
            {isEn
              ? 'Open Google Maps on Tourist Zone'
              : 'Abrir Google Maps en la zona turística'}
          </Text>
        </Pressable>
      </SettingsBottomSheet>
    </View>
  );
}

export default function OfflineMapModal() {
  const { offlineMapVisible, closeOfflineMap } = useSavedPlaces();
  return (
    <Modal
      visible={offlineMapVisible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={closeOfflineMap}
    >
      <SafeAreaProvider>
        <OfflineMapContent />
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  notchBar: { backgroundColor: '#0F5C41', width: '100%' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
    gap: 10,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextCol: { flex: 1 },
  headerTitle: { fontSize: 17, fontWeight: '800' },
  headerSub: { fontSize: 11.5, marginTop: 1 },
  gpsBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navHudBanner: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  navHudIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(5, 10, 8, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navHudTextCol: { flex: 1 },
  navHudPrimary: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  navHudSecondary: {
    color: 'rgba(236, 253, 245, 0.85)',
    fontSize: 11.5,
    marginTop: 2,
  },
  hudProgressTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(5, 10, 8, 0.35)',
    marginTop: 6,
    overflow: 'hidden',
  },
  hudProgressFill: {
    height: '100%',
    backgroundColor: '#FBBF24',
    borderRadius: 2,
  },
  downloadCard: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 8,
  },
  radiusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  radiusPill: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  radiusPillText: { fontSize: 12, fontWeight: '800' },
  dlBtn: {
    flex: 1,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#0F5C41',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  cancelDlBtn: {
    flex: 1,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#E11D48',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  dlBtnText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' },
  trashBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressWrap: { gap: 4 },
  progressTrack: { height: 6, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#34D399' },
  progressText: { fontSize: 11.5, fontWeight: '700' },
  errorText: { color: '#FB7185', fontSize: 11.5, fontWeight: '700' },
  guideRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  osmNote: { fontSize: 11, lineHeight: 15 },
  gmapsGuidePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  gmapsGuideText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  mapArea: { flex: 1, position: 'relative' },
  webView: { flex: 1 },
  loadingBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  trafficOverlayWrap: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 60,
    gap: 6,
    alignItems: 'flex-start',
  },
  mapToolbarRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  styleSwitchWrap: {
    flexDirection: 'row',
    borderRadius: 10,
    borderWidth: 1,
    padding: 2,
    gap: 2,
  },
  stylePill: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  stylePillText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  trafficToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  trafficToggleText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  trafficLegend: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 6,
    gap: 4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  bottomSheet: {
    borderTopWidth: 1,
    paddingTop: 10,
    paddingHorizontal: 14,
    gap: 10,
  },
  pinsStrip: { gap: 8 },
  pinChip: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    maxWidth: 190,
  },
  pinChipText: { fontSize: 12, fontWeight: '700' },
  routeSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  routeInfoCol: { flex: 1, gap: 2 },
  destThumb: {
    width: 46,
    height: 46,
    borderRadius: 10,
  },
  destThumbPlaceholder: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  destTitle: { fontSize: 15, fontWeight: '800' },
  destMeta: { fontSize: 12.5, fontWeight: '800' },
  destDbMeta: { fontSize: 11, fontWeight: '600' },
  originNote: { fontSize: 11.5 },
  startNavBtn: {
    height: 42,
    borderRadius: 12,
    backgroundColor: '#0F5C41',
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  startNavBtnText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
  gmapsMiniBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveEtaBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  etaMetricsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  etaMetric: {
    flex: 1,
    alignItems: 'center',
  },
  etaVal: {
    fontSize: 15,
    fontWeight: '900',
  },
  etaLbl: {
    fontSize: 10.5,
    fontWeight: '700',
    marginTop: 1,
  },
  etaDivider: {
    width: 1,
    height: 26,
  },
  stopNavBtn: {
    height: 42,
    borderRadius: 12,
    backgroundColor: '#E11D48',
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stopNavBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  stepRow: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  stepNumBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#0F5C41',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepNumText: {
    color: '#34D399',
    fontSize: 12,
    fontWeight: '900',
  },
  stepText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
  },
  openGmapsZoneBtn: {
    marginTop: 4,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#0F5C41',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  openGmapsZoneBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
