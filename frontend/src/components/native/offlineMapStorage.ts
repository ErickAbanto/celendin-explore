import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import {
  CELENDIN_CENTER,
  OFFLINE_RADIUS_PRESETS,
  computeTilesForRadius,
  computeTouristZoneViewport,
  decodePolyline,
  estimateRemainingMinutes,
  fetchElevationMeters,
  formatDurationCompact,
  getOsmTileUrl,
  getTileKey,
  haversineDistanceKm,
  resolvePlaceCoordinates,
  selectMostAccessibleOsrmRoute,
  type GeoPoint,
  type OsrmRouteCandidate,
} from '../utils/offlineMapMath';
import type {
  CachedRoadRoute,
  CachedRoadStep,
  OfflineMapMetadata,
  OfflineMapProgress,
  OfflineMapRadiusKm,
  OfflineMapStyleId,
  OfflineStreetWay,
  PlaceDTO,
} from '../types/models';

const OFFLINE_MAP_META_KEY = '@celendin_explore_offline_map_meta_v1';
const OFFLINE_ROUTES_KEY = '@celendin_explore_offline_routes_v1';
const OFFLINE_STREETS_KEY = '@celendin_explore_offline_streets_v1';
const WEB_TILE_CACHE_NAME = 'celendin-offline-map-tiles-v1';
const MAP_DIR_NAME = 'celendin-offline-map';
const TILES_DIR_NAME = 'tiles';

export interface OfflinePlacePin {
  id: string;
  nombre: string;
  categoria: string;
  ubicacion: string;
  direccionCorta: string;
  distanciaCorta: string;
  altitudTexto: string;
  precioTexto: string;
  horario: string;
  tiempoEstimado: string;
  latitude: number;
  longitude: number;
  hasExactCoords: boolean;
}

function getNativeMapDir(): Directory {
  return new Directory(Paths.document, MAP_DIR_NAME);
}

function getNativeTilesDir(): Directory {
  return new Directory(getNativeMapDir(), TILES_DIR_NAME);
}

export function getNativeMapDirectoryUri(): string {
  return getNativeMapDir().uri;
}

export async function loadOfflineMapMetadata(): Promise<OfflineMapMetadata | null> {
  try {
    const raw = await AsyncStorage.getItem(OFFLINE_MAP_META_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<OfflineMapMetadata> | null;
    if (!parsed || typeof parsed !== 'object' || !parsed.downloaded) {
      return null;
    }
    return {
      downloaded: Boolean(parsed.downloaded),
      radiusKm:
        parsed.radiusKm === 15 ||
        parsed.radiusKm === 25 ||
        parsed.radiusKm === 35
          ? parsed.radiusKm
          : 25,
      styleId:
        parsed.styleId === 'esri_streets' ||
        parsed.styleId === 'esri_sat' ||
        parsed.styleId === 'osm'
          ? parsed.styleId
          : 'esri_streets',
      tileCount: Number(parsed.tileCount) || 0,
      totalRequestedTiles: Number(parsed.totalRequestedTiles) || 0,
      downloadedBytes: Number(parsed.downloadedBytes) || 0,
      downloadedAt:
        typeof parsed.downloadedAt === 'string'
          ? parsed.downloadedAt
          : new Date().toISOString(),
      centerLat: Number(parsed.centerLat) || CELENDIN_CENTER.latitude,
      centerLng: Number(parsed.centerLng) || CELENDIN_CENTER.longitude,
      zooms: Array.isArray(parsed.zooms) ? parsed.zooms : [11, 12, 13, 14],
    };
  } catch {
    return null;
  }
}

export async function loadCachedRoadRoutes(): Promise<
  Record<string, CachedRoadRoute>
> {
  try {
    const raw = await AsyncStorage.getItem(OFFLINE_ROUTES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, CachedRoadRoute> | null;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export async function loadCachedCelendinStreets(): Promise<OfflineStreetWay[]> {
  try {
    const raw = await AsyncStorage.getItem(OFFLINE_STREETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as OfflineStreetWay[] | null;
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface OverpassElement {
  type?: 'node' | 'way';
  id?: number;
  lat?: number;
  lon?: number;
  nodes?: number[];
  tags?: Record<string, string>;
}

async function fetchCelendinElevationGrid(): Promise<number[][] | null> {
  // Grilla 5x5 sobre el casco urbano de Celendín (-6.888..-6.842, -78.172..-78.120)
  const lats: number[] = [];
  const lngs: number[] = [];
  for (let r = 0; r < 5; r++) {
    const lat = -6.888 + (r / 4) * (-6.842 - -6.888);
    for (let c = 0; c < 5; c++) {
      const lng = -78.172 + (c / 4) * (-78.120 - -78.172);
      lats.push(Number(lat.toFixed(5)));
      lngs.push(Number(lng.toFixed(5)));
    }
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const url = `https://api.open-meteo.com/v1/elevation?latitude=${lats.join(
      ','
    )}&longitude=${lngs.join(',')}`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as { elevation?: number[] };
    const arr = data?.elevation;
    if (!Array.isArray(arr) || arr.length < 25) return null;
    const grid: number[][] = [];
    for (let r = 0; r < 5; r++) {
      grid.push(arr.slice(r * 5, r * 5 + 5).map((v) => Number(v) || 2625));
    }
    return grid;
  } catch {
    return null;
  }
}

function sampleGridElevation(
  grid: number[][] | null,
  lat: number,
  lng: number
): number {
  if (!grid) {
    // Gradiente aproximado de Celendín (hacia el oeste/San Isidro sube)
    return 2625 + (-78.145 - lng) * 4000;
  }
  const u = Math.max(0, Math.min(1, (lat - -6.888) / (-6.842 - -6.888)));
  const v = Math.max(0, Math.min(1, (lng - -78.172) / (-78.120 - -78.172)));
  const r = Math.min(3, Math.floor(u * 4));
  const c = Math.min(3, Math.floor(v * 4));
  const du = u * 4 - r;
  const dv = v * 4 - c;
  const e00 = grid[r][c];
  const e01 = grid[r][c + 1];
  const e10 = grid[r + 1][c];
  const e11 = grid[r + 1][c + 1];
  return (
    e00 * (1 - du) * (1 - dv) +
    e01 * (1 - du) * dv +
    e10 * du * (1 - dv) +
    e11 * du * dv
  );
}

export async function fetchAndCacheCelendinStreets(): Promise<
  OfflineStreetWay[]
> {
  // Consulta la red vial urbana de Celendín (sentidos únicos y vías transitables) en OpenStreetMap Overpass
  const query =
    '[out:json][timeout:14];' +
    'way["highway"~"primary|secondary|tertiary|residential|unclassified|living_street|track"]' +
    '(-6.888,-78.172,-6.842,-78.120);' +
    'out body;>;out skel qt;';

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const [res, elevGrid] = await Promise.all([
      fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'AppTurismoCelendin/1.0',
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal,
      }),
      fetchCelendinElevationGrid(),
    ]);
    clearTimeout(timer);
    if (!res.ok) return loadCachedCelendinStreets();

    const data = (await res.json()) as { elements?: OverpassElement[] };
    const elements = Array.isArray(data?.elements) ? data.elements : [];
    const nodeMap = new Map<number, [number, number]>();

    for (const el of elements) {
      if (
        el.type === 'node' &&
        typeof el.id === 'number' &&
        typeof el.lat === 'number' &&
        typeof el.lon === 'number'
      ) {
        nodeMap.set(el.id, [el.lat, el.lon]);
      }
    }

    const streets: OfflineStreetWay[] = [];
    for (const el of elements) {
      if (el.type !== 'way' || typeof el.id !== 'number' || !el.nodes?.length) {
        continue;
      }
      const pts: [number, number][] = [];
      for (const nid of el.nodes) {
        const pt = nodeMap.get(nid);
        if (pt) pts.push(pt);
      }
      if (pts.length < 2) continue;

      const tags = el.tags || {};
      const hw = tags.highway || '';
      const rawOneway = (tags.oneway || '').toLowerCase();
      const oneway: OfflineStreetWay['oneway'] =
        rawOneway === '-1' || rawOneway === 'reverse'
          ? 'reverse'
          : rawOneway === 'yes' || rawOneway === '1' || rawOneway === 'true'
          ? 'yes'
          : 'no';

      const roadClass: OfflineStreetWay['roadClass'] =
        hw === 'primary' || hw === 'secondary' || hw === 'tertiary'
          ? 'main'
          : hw === 'track'
          ? 'track'
          : 'street';

      const startPt = oneway === 'reverse' ? pts[pts.length - 1] : pts[0];
      const endPt = oneway === 'reverse' ? pts[0] : pts[pts.length - 1];
      const elevStart = sampleGridElevation(elevGrid, startPt[0], startPt[1]);
      const elevEnd = sampleGridElevation(elevGrid, endPt[0], endPt[1]);
      const diff = elevEnd - elevStart;
      const slope: OfflineStreetWay['slope'] =
        diff > 1.5 ? 'up' : diff < -1.5 ? 'down' : 'flat';

      streets.push({
        id: el.id,
        name: tags.name || '',
        oneway,
        roadClass,
        slope,
        points: pts,
      });
    }

    if (streets.length > 0) {
      await AsyncStorage.setItem(OFFLINE_STREETS_KEY, JSON.stringify(streets));
      return streets;
    }
    return loadCachedCelendinStreets();
  } catch {
    return loadCachedCelendinStreets();
  }
}

interface OsrmApiStep {
  distance?: number;
  duration?: number;
  name?: string;
  maneuver?: {
    type?: string;
    modifier?: string;
    location?: [number, number];
  };
}

interface OsrmApiResponse {
  code?: string;
  routes?: OsrmRouteCandidate[];
}

interface ValhallaManeuver {
  type?: number;
  instruction?: string;
  verbal_pre_transition_instruction?: string;
  street_names?: string[];
  length?: number;
  time?: number;
  begin_shape_index?: number;
}

interface ValhallaResponse {
  trip?: {
    summary?: { length?: number; time?: number };
    legs?: Array<{
      shape?: string;
      maneuvers?: ValhallaManeuver[];
    }>;
  };
}

export async function fetchValhallaCarRoute(
  origin: GeoPoint,
  placeId: string,
  destination: GeoPoint,
  isEn = false
): Promise<CachedRoadRoute | null> {
  const payload = {
    locations: [
      { lat: origin.latitude, lon: origin.longitude, type: 'break' },
      { lat: destination.latitude, lon: destination.longitude, type: 'break' },
    ],
    costing: 'auto',
    costing_options: {
      auto: {
        use_tracks: 0.35,
        use_highways: 0.85,
        use_tolls: 0.5,
      },
    },
    directions_options: {
      units: 'kilometers',
      language: isEn ? 'en-US' : 'es-ES',
    },
  };

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7500);
    const url = `https://valhalla1.openstreetmap.de/route?json=${encodeURIComponent(
      JSON.stringify(payload)
    )}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'AppTurismoCelendin/1.0' },
    });
    clearTimeout(timer);
    if (!res.ok) return null;

    const data = (await res.json()) as ValhallaResponse;
    const leg = data?.trip?.legs?.[0];
    if (!leg?.shape) return null;

    const coordinates = decodePolyline(leg.shape, 6);
    if (coordinates.length < 2) return null;

    const steps: CachedRoadStep[] = (leg.maneuvers || [])
      .filter((m) => typeof m.begin_shape_index === 'number')
      .map((m) => {
        const idx = Math.max(
          0,
          Math.min(coordinates.length - 1, m.begin_shape_index || 0)
        );
        const pt = coordinates[idx];
        return {
          latitude: pt[0],
          longitude: pt[1],
          distanceMeters: (Number(m.length) || 0) * 1000,
          durationSeconds: Number(m.time) || 0,
          maneuverType: m.type === 4 || m.type === 5 ? 'arrive' : 'turn',
          roadName: m.street_names?.[0],
          verbalInstruction:
            m.verbal_pre_transition_instruction || m.instruction,
        };
      });

    const summary = data.trip?.summary;
    return {
      placeId,
      coordinates,
      distanceMeters: (Number(summary?.length) || 0) * 1000,
      durationSeconds: Number(summary?.time) || 0,
      steps,
      updatedAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export async function fetchSingleRoadRoute(
  origin: GeoPoint,
  placeId: string,
  destination: GeoPoint,
  isEn = false
): Promise<CachedRoadRoute | null> {
  // 1. Intentar primero con Valhalla (motor automotriz con evasión de trochas y calles en contra)
  const valhallaRoute = await fetchValhallaCarRoute(
    origin,
    placeId,
    destination,
    isEn
  );
  if (valhallaRoute) return valhallaRoute;

  // 2. Respaldo con OSRM filtrando por la ruta más accesible
  const osrmBase =
    `https://router.project-osrm.org/route/v1/driving/` +
    `${origin.longitude.toFixed(5)},${origin.latitude.toFixed(5)};` +
    `${destination.longitude.toFixed(5)},${destination.latitude.toFixed(5)}` +
    `?overview=full&geometries=geojson&steps=true&alternatives=true`;

  const fetchOsrmCandidate = async (
    url: string
  ): Promise<OsrmRouteCandidate | null> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) return null;
      const data = (await res.json()) as OsrmApiResponse;
      return selectMostAccessibleOsrmRoute(data?.routes || []);
    } finally {
      clearTimeout(timer);
    }
  };

  try {
    const route =
      (await fetchOsrmCandidate(`${osrmBase}&continue_straight=true`)) ||
      (await fetchOsrmCandidate(osrmBase));
    const rawCoords = route?.geometry?.coordinates;
    if (!route || !Array.isArray(rawCoords) || rawCoords.length < 2) {
      return null;
    }

    const coordinates: [number, number][] = rawCoords.map(([lng, lat]) => [
      lat,
      lng,
    ]);

    const rawSteps = route.legs?.[0]?.steps || [];
    const steps: CachedRoadStep[] = rawSteps
      .filter((s) => Array.isArray(s.maneuver?.location))
      .map((s) => ({
        latitude: Number(s.maneuver!.location![1]),
        longitude: Number(s.maneuver!.location![0]),
        distanceMeters: Number(s.distance) || 0,
        durationSeconds: Number(s.duration) || 0,
        maneuverType: String(s.maneuver?.type || 'turn'),
        maneuverModifier: s.maneuver?.modifier
          ? String(s.maneuver.modifier)
          : undefined,
        roadName: s.name ? String(s.name) : undefined,
      }));

    return {
      placeId,
      coordinates,
      distanceMeters: Number(route.distance) || 0,
      durationSeconds: Number(route.duration) || 0,
      steps,
      updatedAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export async function estimatePlaceMetricsFromCelendin(
  destination: GeoPoint
): Promise<{
  distanciaCorta: string;
  tiempoEstimado: string;
  altitudTexto?: string;
}> {
  const [roadRoute, elevationMeters] = await Promise.all([
    fetchSingleRoadRoute(CELENDIN_CENTER, '__place_metrics__', destination, false),
    fetchElevationMeters(destination.latitude, destination.longitude),
  ]);

  const rawLineKm = haversineDistanceKm(CELENDIN_CENTER, destination);
  const hasRoad = Boolean(roadRoute && roadRoute.distanceMeters > 50);
  const routeDistKm = hasRoad
    ? roadRoute!.distanceMeters / 1000
    : rawLineKm * 1.45;

  const distanciaCorta =
    routeDistKm < 0.4
      ? 'Centro'
      : routeDistKm < 1
      ? `${Math.round(routeDistKm * 1000)} m`
      : `${routeDistKm.toFixed(1)} km`;

  const mins = estimateRemainingMinutes(
    routeDistKm,
    null,
    roadRoute?.durationSeconds,
    roadRoute?.distanceMeters,
    hasRoad
  );
  const tiempoEstimado =
    mins <= 0
      ? '2 min en auto'
      : `${formatDurationCompact(mins, false)} en auto`;

  const altitudTexto =
    elevationMeters !== null
      ? `${elevationMeters.toLocaleString('en-US')} m`
      : undefined;

  return {
    distanciaCorta,
    tiempoEstimado,
    ...(altitudTexto ? { altitudTexto } : {}),
  };
}

export async function saveCachedRoadRoute(
  route: CachedRoadRoute
): Promise<Record<string, CachedRoadRoute>> {
  const prev = await loadCachedRoadRoutes();
  const next = { ...prev, [route.placeId]: route };
  try {
    await AsyncStorage.setItem(OFFLINE_ROUTES_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
  return next;
}

export async function removeCachedRoadRoute(placeId: string): Promise<void> {
  if (!placeId) return;
  try {
    const prev = await loadCachedRoadRoutes();
    if (!(placeId in prev)) return;
    const { [placeId]: _removed, ...rest } = prev;
    await AsyncStorage.setItem(OFFLINE_ROUTES_KEY, JSON.stringify(rest));
  } catch {
    // Ignore storage cleanup errors
  }
}

export async function fetchAndCacheAllPlaceRoutes(
  places: PlaceDTO[],
  origin: GeoPoint = CELENDIN_CENTER
): Promise<Record<string, CachedRoadRoute>> {
  const existing = await loadCachedRoadRoutes();
  const next: Record<string, CachedRoadRoute> = { ...existing };

  for (const place of places) {
    const dest = resolvePlaceCoordinates(place);
    if (!dest) continue;
    const fetched = await fetchSingleRoadRoute(origin, place.id, dest);
    if (fetched) {
      next[place.id] = fetched;
    }
  }

  try {
    await AsyncStorage.setItem(OFFLINE_ROUTES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage write error
  }
  return next;
}

export async function clearOfflineMapStorage(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([
      OFFLINE_MAP_META_KEY,
      OFFLINE_ROUTES_KEY,
      OFFLINE_STREETS_KEY,
    ]);
  } catch {
    // Ignore storage removal errors
  }

  if (Platform.OS === 'web') {
    if (typeof caches !== 'undefined') {
      try {
        await caches.delete(WEB_TILE_CACHE_NAME);
      } catch {
        // Ignore cache delete error
      }
    }
    return;
  }

  try {
    const mapDir = getNativeMapDir();
    if (mapDir.exists) {
      mapDir.delete();
    }
  } catch {
    // Ignore cleanup errors
  }
}

export async function downloadOfflineProvinceMap(options: {
  radiusKm: OfflineMapRadiusKm;
  styleId?: OfflineMapStyleId;
  places: PlaceDTO[];
  onProgress?: (progress: OfflineMapProgress) => void;
  shouldCancel?: () => boolean;
}): Promise<{
  ok: boolean;
  cancelled?: boolean;
  metadata?: OfflineMapMetadata;
  error?: string;
}> {
  const styleId: OfflineMapStyleId = options.styleId || 'esri_streets';
  const preset =
    OFFLINE_RADIUS_PRESETS.find((p) => p.km === options.radiusKm) ||
    OFFLINE_RADIUS_PRESETS[1];

  const extraPoints: GeoPoint[] = [];
  for (const place of options.places) {
    const pt = resolvePlaceCoordinates(place);
    if (pt) extraPoints.push(pt);
  }

  const tiles = computeTilesForRadius(
    CELENDIN_CENTER,
    preset.km,
    preset.zooms,
    extraPoints
  );

  let completed = 0;
  let downloadedCount = 0;
  let totalBytes = 0;

  if (Platform.OS === 'web') {
    const cache =
      typeof caches !== 'undefined'
        ? await caches.open(WEB_TILE_CACHE_NAME)
        : null;

    const batchSize = 4;
    for (let i = 0; i < tiles.length; i += batchSize) {
      if (options.shouldCancel?.()) {
        return { ok: false, cancelled: true };
      }
      const batch = tiles.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (tile) => {
          const url = getOsmTileUrl(tile, styleId);
          try {
            const res = await fetch(url, { mode: 'cors' });
            if (res.ok) {
              const blob = await res.clone().blob();
              totalBytes += blob.size || 18000;
              downloadedCount += 1;
              if (cache) {
                await cache.put(url, res);
              }
            }
          } catch {
            // Skip unreachable tile
          } finally {
            completed += 1;
            options.onProgress?.({
              completed,
              total: tiles.length,
              bytes: totalBytes,
            });
          }
        })
      );
    }
  } else {
    const mapDir = getNativeMapDir();
    const tilesDir = getNativeTilesDir();
    if (!mapDir.exists) {
      mapDir.create({ intermediates: true, idempotent: true });
    }
    if (!tilesDir.exists) {
      tilesDir.create({ intermediates: true, idempotent: true });
    }

    const batchSize = 4;
    for (let i = 0; i < tiles.length; i += batchSize) {
      if (options.shouldCancel?.()) {
        return { ok: false, cancelled: true };
      }
      const batch = tiles.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (tile) => {
          const url = getOsmTileUrl(tile, styleId);
          const fileName = `${getTileKey(tile, styleId)}.png`;
          const destFile = new File(tilesDir, fileName);
          try {
            const downloaded = await File.downloadFileAsync(url, destFile, {
              idempotent: true,
              headers: {
                'User-Agent':
                  'ExploraCelendinApp/1.0 (+https://celendin-explore.onrender.com)',
              },
            });
            const size = downloaded.size || 0;
            if (size > 0) {
              totalBytes += size;
              downloadedCount += 1;
            }
          } catch {
            // Skip failed tile
          } finally {
            completed += 1;
            options.onProgress?.({
              completed,
              total: tiles.length,
              bytes: totalBytes,
            });
          }
        })
      );
    }
  }

  if (downloadedCount === 0) {
    return {
      ok: false,
      error:
        'No se pudieron descargar los cuadrantes del mapa. Verifica tu conexión a internet e inténtalo nuevamente.',
    };
  }

  // Descargar y guardar rutas reales por carretera de OpenStreetMap (OSRM) y sentidos de calles
  if (!options.shouldCancel?.()) {
    await Promise.all([
      fetchAndCacheAllPlaceRoutes(options.places, CELENDIN_CENTER),
      fetchAndCacheCelendinStreets(),
    ]);
  }

  const metadata: OfflineMapMetadata = {
    downloaded: true,
    radiusKm: preset.km,
    styleId,
    tileCount: downloadedCount,
    totalRequestedTiles: tiles.length,
    downloadedBytes: totalBytes,
    downloadedAt: new Date().toISOString(),
    centerLat: CELENDIN_CENTER.latitude,
    centerLng: CELENDIN_CENTER.longitude,
    zooms: [...preset.zooms],
  };

  await AsyncStorage.setItem(OFFLINE_MAP_META_KEY, JSON.stringify(metadata));
  return { ok: true, metadata };
}

export function buildOfflinePlacePins(
  places: PlaceDTO[],
  resolvedCoordsMap?: Record<string, GeoPoint>
): OfflinePlacePin[] {
  const pins: OfflinePlacePin[] = [];
  for (const place of places) {
    const coords =
      resolvePlaceCoordinates(place) ||
      (place.id ? resolvedCoordsMap?.[place.id] : undefined) ||
      null;
    pins.push({
      id: place.id,
      nombre: place.nombre,
      categoria: place.categoria || 'Destino',
      ubicacion: place.ubicacion || 'Celendín, Cajamarca',
      direccionCorta: place.direccionCorta || place.ubicacion || 'Celendín',
      distanciaCorta: place.distanciaCorta || 'Celendín',
      altitudTexto: place.altitudTexto || '',
      precioTexto: place.precioTexto || 'Libre',
      horario: place.horario || '',
      tiempoEstimado: place.tiempoEstimado || '',
      latitude: coords ? coords.latitude : CELENDIN_CENTER.latitude,
      longitude: coords ? coords.longitude : CELENDIN_CENTER.longitude,
      hasExactCoords: Boolean(coords),
    });
  }
  return pins;
}

export function buildOfflineMapViewerHtml(params: {
  pins: OfflinePlacePin[];
  selectedPlaceId: string | null;
  userLocation: GeoPoint | null;
  userHeading?: number | null;
  routeCoordinates?: [number, number][] | null;
  snappedRoutePoint?: GeoPoint | null;
  snappedSegmentIndex?: number;
  nextTurnPoint?: GeoPoint | null;
  streets?: OfflineStreetWay[];
  showTrafficDirections?: boolean;
  styleId?: OfflineMapStyleId;
  navActive?: boolean;
  darkMode: boolean;
  isEn: boolean;
  preferLocalTiles: boolean;
  initialZoom?: number;
}): string {
  const zoneViewport = computeTouristZoneViewport(params.pins);
  const activeStyle: OfflineMapStyleId = params.styleId || 'esri_streets';
  const payload = JSON.stringify({
    pins: params.pins,
    selectedPlaceId: params.selectedPlaceId,
    userLocation: params.userLocation,
    userHeading: params.userHeading ?? null,
    routeCoordinates: params.routeCoordinates ?? null,
    snappedRoutePoint: params.snappedRoutePoint ?? null,
    snappedSegmentIndex: params.snappedSegmentIndex ?? 0,
    nextTurnPoint: params.nextTurnPoint ?? null,
    streets: params.streets ?? [],
    showTrafficDirections: params.showTrafficDirections !== false,
    styleId: activeStyle,
    navActive: Boolean(params.navActive),
    center: zoneViewport.center,
    darkMode: params.darkMode,
    isEn: params.isEn,
    preferLocalTiles: params.preferLocalTiles,
    initialZoom: params.initialZoom || zoneViewport.zoom,
  });

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />
  <style>
    * { box-sizing: border-box; user-select: none; -webkit-user-select: none; }
    html, body {
      margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden;
      background: ${params.darkMode ? '#07100D' : '#E7EFEA'};
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    #mapWrap { position: relative; width: 100%; height: 100%; touch-action: none; }
    canvas { display: block; width: 100%; height: 100%; }
    .controls {
      position: absolute; right: 12px; top: 12px;
      display: flex; flex-direction: column; gap: 8px; z-index: 10;
    }
    .ctrlBtn {
      width: 40px; height: 40px; border-radius: 12px; border: 1px solid rgba(52,211,153,0.3);
      background: ${params.darkMode ? 'rgba(15,24,21,0.92)' : 'rgba(255,255,255,0.94)'};
      color: ${params.darkMode ? '#F9FAFB' : '#0F5C41'};
      font-size: 20px; font-weight: 800; display: flex; align-items: center; justify-content: center;
      box-shadow: 0 3px 10px rgba(0,0,0,0.22); cursor: pointer;
    }
    .ctrlBtn:active { transform: scale(0.94); }
    .attribution {
      position: absolute; left: 10px; bottom: 8px; z-index: 5;
      background: ${params.darkMode ? 'rgba(5,10,8,0.72)' : 'rgba(255,255,255,0.8)'};
      color: ${params.darkMode ? '#9CA3AF' : '#4B5563'};
      font-size: 10px; padding: 3px 7px; border-radius: 6px;
    }
  </style>
</head>
<body>
  <div id="mapWrap">
    <canvas id="mapCanvas"></canvas>
    <div class="controls">
      <button class="ctrlBtn" id="zoomInBtn" aria-label="Zoom in">+</button>
      <button class="ctrlBtn" id="zoomOutBtn" aria-label="Zoom out">−</button>
      <button class="ctrlBtn" id="centerBtn" aria-label="Center">◎</button>
    </div>
    <div class="attribution" id="attribEl">${
      activeStyle === 'osm' ? '© OpenStreetMap' : '© Esri · ArcGIS'
    }</div>
  </div>
  <script>
    (function() {
      var CFG = ${payload};
      var TILE_SIZE = 256;
      var canvas = document.getElementById('mapCanvas');
      var ctx = canvas.getContext('2d');
      var dpr = Math.min(window.devicePixelRatio || 1, 2);

      var zoom = CFG.initialZoom || 12;
      var minZoom = 11;
      var maxZoom = 15;
      var centerLat = CFG.center.latitude;
      var centerLng = CFG.center.longitude;
      var autoFollow = Boolean(CFG.navActive);

      if (CFG.navActive && CFG.userLocation) {
        centerLat = CFG.userLocation.latitude;
        centerLng = CFG.userLocation.longitude;
        zoom = 14;
      } else if (CFG.selectedPlaceId) {
        var found = CFG.pins.find(function(p) { return p.id === CFG.selectedPlaceId; });
        if (found) {
          centerLat = found.latitude;
          centerLng = found.longitude;
          zoom = 13;
        }
      }

      var tileCache = {};
      var webCachePromise = (typeof caches !== 'undefined') ? caches.open('${WEB_TILE_CACHE_NAME}') : null;

      function lon2x(lon, z) { return ((lon + 180) / 360) * Math.pow(2, z); }
      function lat2y(lat, z) {
        var r = lat * Math.PI / 180;
        return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * Math.pow(2, z);
      }
      function x2lon(x, z) { return (x / Math.pow(2, z)) * 360 - 180; }
      function y2lat(y, z) {
        var n = Math.PI - (2 * Math.PI * y) / Math.pow(2, z);
        return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
      }
      function worldPixel(lat, lng, z) {
        return { x: lon2x(lng, z) * TILE_SIZE, y: lat2y(lat, z) * TILE_SIZE };
      }

      function resize() {
        canvas.width = window.innerWidth * dpr;
        canvas.height = window.innerHeight * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        draw();
      }

      function getTileRemoteUrl(z, x, y) {
        if (CFG.styleId === 'esri_streets') {
          return 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/' + z + '/' + y + '/' + x;
        }
        if (CFG.styleId === 'esri_sat') {
          return 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/' + z + '/' + y + '/' + x;
        }
        return 'https://tile.openstreetmap.org/' + z + '/' + x + '/' + y + '.png';
      }

      function loadTile(z, x, y) {
        var stylePrefix = CFG.styleId || 'esri_streets';
        var key = stylePrefix + '_' + z + '_' + x + '_' + y;
        if (tileCache[key]) return tileCache[key];

        var entry = { status: 'loading', img: null };
        tileCache[key] = entry;

        var osmUrl = getTileRemoteUrl(z, x, y);
        var img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = function() {
          entry.status = 'ready';
          entry.img = img;
          draw();
        };
        img.onerror = function() {
          if (CFG.preferLocalTiles && img.src !== osmUrl) {
            img.src = osmUrl;
          } else {
            entry.status = 'error';
            draw();
          }
        };

        if (webCachePromise) {
          webCachePromise.then(function(cache) {
            return cache.match(osmUrl);
          }).then(function(match) {
            if (match) {
              return match.blob().then(function(blob) {
                img.src = URL.createObjectURL(blob);
              });
            }
            img.src = osmUrl;
          }).catch(function() {
            img.src = osmUrl;
          });
        } else if (CFG.preferLocalTiles) {
          img.src = './tiles/' + key + '.png';
        } else {
          img.src = osmUrl;
        }
        return entry;
      }

      function postSelect(placeId) {
        var msg = JSON.stringify({ type: 'selectPlace', placeId: placeId });
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(msg);
        } else if (window.parent && window.parent !== window) {
          window.parent.postMessage(msg, '*');
        }
      }

      window.__updateLiveNavState = function(next) {
        if (!next) return;
        if (Array.isArray(next.pins)) CFG.pins = next.pins;
        if (next.selectedPlaceId !== undefined) CFG.selectedPlaceId = next.selectedPlaceId;
        if (next.userLocation !== undefined) CFG.userLocation = next.userLocation;
        if (next.userHeading !== undefined) CFG.userHeading = next.userHeading;
        if (next.routeCoordinates !== undefined) CFG.routeCoordinates = next.routeCoordinates;
        if (next.snappedRoutePoint !== undefined) CFG.snappedRoutePoint = next.snappedRoutePoint;
        if (next.snappedSegmentIndex !== undefined) CFG.snappedSegmentIndex = next.snappedSegmentIndex;
        if (next.nextTurnPoint !== undefined) CFG.nextTurnPoint = next.nextTurnPoint;
        if (Array.isArray(next.streets)) CFG.streets = next.streets;
        if (next.showTrafficDirections !== undefined) CFG.showTrafficDirections = Boolean(next.showTrafficDirections);
        if (next.styleId && next.styleId !== CFG.styleId) {
          CFG.styleId = next.styleId;
          var attrib = document.getElementById('attribEl');
          if (attrib) attrib.textContent = CFG.styleId === 'osm' ? '© OpenStreetMap' : '© Esri · ArcGIS';
        }
        if (next.navActive !== undefined) {
          var wasActive = CFG.navActive;
          CFG.navActive = Boolean(next.navActive);
          if (CFG.navActive && !wasActive) {
            autoFollow = true;
            if (zoom < 14) zoom = 14;
          }
        }
        if (next.centerOnUser && CFG.userLocation) {
          autoFollow = true;
          centerLat = CFG.userLocation.latitude;
          centerLng = CFG.userLocation.longitude;
          if (zoom < 14) zoom = 14;
        } else if (next.centerOnPlaceId) {
          var p = CFG.pins.find(function(x) { return x.id === next.centerOnPlaceId; });
          if (p) {
            autoFollow = false;
            centerLat = p.latitude;
            centerLng = p.longitude;
            if (zoom < 14) zoom = 14;
          }
        } else if (CFG.navActive && autoFollow && CFG.userLocation) {
          centerLat = CFG.userLocation.latitude;
          centerLng = CFG.userLocation.longitude;
        }
        draw();
      };

      window.addEventListener('message', function(ev) {
        try {
          var msg = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data;
          if (msg && msg.type === 'liveNavState') {
            window.__updateLiveNavState(msg.payload);
          }
        } catch (e) {}
      });

      var hitTargets = [];

      function draw() {
        var w = window.innerWidth;
        var h = window.innerHeight;
        ctx.fillStyle = CFG.darkMode ? '#07100D' : '#E7EFEA';
        ctx.fillRect(0, 0, w, h);

        var tileZ = Math.min(14, Math.max(11, Math.round(zoom)));
        var scale = Math.pow(2, zoom - tileZ);
        var centerPx = worldPixel(centerLat, centerLng, tileZ);
        var halfW = w / 2;
        var halfH = h / 2;

        var startX = Math.floor((centerPx.x - halfW / scale) / TILE_SIZE);
        var endX = Math.floor((centerPx.x + halfW / scale) / TILE_SIZE);
        var startY = Math.floor((centerPx.y - halfH / scale) / TILE_SIZE);
        var endY = Math.floor((centerPx.y + halfH / scale) / TILE_SIZE);
        var maxIdx = Math.pow(2, tileZ) - 1;

        for (var tx = startX; tx <= endX; tx++) {
          for (var ty = startY; ty <= endY; ty++) {
            if (tx < 0 || ty < 0 || tx > maxIdx || ty > maxIdx) continue;
            var sx = halfW + (tx * TILE_SIZE - centerPx.x) * scale;
            var sy = halfH + (ty * TILE_SIZE - centerPx.y) * scale;
            var sSize = TILE_SIZE * scale;

            var tile = loadTile(tileZ, tx, ty);
            if (tile.status === 'ready' && tile.img) {
              ctx.drawImage(tile.img, sx, sy, sSize + 0.5, sSize + 0.5);
            } else {
              ctx.strokeStyle = CFG.darkMode ? 'rgba(52,211,153,0.08)' : 'rgba(15,92,65,0.08)';
              ctx.lineWidth = 1;
              ctx.strokeRect(sx, sy, sSize, sSize);
            }
          }
        }

        if (CFG.darkMode) {
          ctx.fillStyle = 'rgba(5, 16, 12, 0.16)';
          ctx.fillRect(0, 0, w, h);
        }

        function toScreen(lat, lng) {
          var p = worldPixel(lat, lng, tileZ);
          return {
            x: halfW + (p.x - centerPx.x) * scale,
            y: halfH + (p.y - centerPx.y) * scale
          };
        }

        // Draw drivable street references: Subida (up), Bajada (down), En contra (wrong-way)
        var activeDestPin = CFG.selectedPlaceId
          ? CFG.pins.find(function(p) { return p.id === CFG.selectedPlaceId; })
          : null;
        var travelOrigin = CFG.userLocation || { latitude: -6.86543, longitude: -78.14547 };
        var travelVec = null;
        if (activeDestPin) {
          var tOriginPx = toScreen(travelOrigin.latitude, travelOrigin.longitude);
          var tDestPx = toScreen(activeDestPin.latitude, activeDestPin.longitude);
          var tvx = tDestPx.x - tOriginPx.x;
          var tvy = tDestPx.y - tOriginPx.y;
          var tvLen = Math.hypot(tvx, tvy);
          if (tvLen > 4) {
            travelVec = { x: tvx / tvLen, y: tvy / tvLen };
          }
        }

        if (CFG.showTrafficDirections && Array.isArray(CFG.streets) && CFG.streets.length > 0 && zoom >= 12.2) {
          for (var sIdx = 0; sIdx < CFG.streets.length; sIdx++) {
            var st = CFG.streets[sIdx];
            if (!st.points || st.points.length < 2) continue;

            ctx.save();
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            var screenPts = [];
            for (var pIdx = 0; pIdx < st.points.length; pIdx++) {
              var sp = toScreen(st.points[pIdx][0], st.points[pIdx][1]);
              screenPts.push(sp);
              if (pIdx === 0) ctx.moveTo(sp.x, sp.y);
              else ctx.lineTo(sp.x, sp.y);
            }

            if (st.oneway !== 'no') {
              var isRev = st.oneway === 'reverse';
              var sStart = isRev ? screenPts[screenPts.length - 1] : screenPts[0];
              var sEnd = isRev ? screenPts[0] : screenPts[screenPts.length - 1];
              var sDx = sEnd.x - sStart.x;
              var sDy = sEnd.y - sStart.y;
              var sLen = Math.hypot(sDx, sDy);
              var isAgainstRoute = false;
              if (travelVec && sLen > 4) {
                var dot = (sDx / sLen) * travelVec.x + (sDy / sLen) * travelVec.y;
                if (dot < -0.35) isAgainstRoute = true;
              }

              var lineColor = isAgainstRoute
                ? 'rgba(244, 63, 94, 0.72)'
                : st.slope === 'up'
                ? 'rgba(16, 185, 129, 0.72)'
                : 'rgba(2, 132, 199, 0.72)';
              var arrowColor = isAgainstRoute
                ? '#F43F5E'
                : st.slope === 'up'
                ? '#10B981'
                : '#0284C7';

              ctx.lineWidth = 3.2;
              ctx.strokeStyle = lineColor;
              ctx.stroke();

              // Flechas direccionales (o X roja si va en contra)
              for (var k = 0; k < screenPts.length - 1; k++) {
                var a = isRev ? screenPts[k + 1] : screenPts[k];
                var b = isRev ? screenPts[k] : screenPts[k + 1];
                var segDx = b.x - a.x;
                var segDy = b.y - a.y;
                var segLen = Math.hypot(segDx, segDy);
                if (segLen < 22) continue;
                var mx = (a.x + b.x) / 2;
                var my = (a.y + b.y) / 2;
                if (mx < -20 || mx > w + 20 || my < -20 || my > h + 20) continue;
                var ang = Math.atan2(segDy, segDx);
                ctx.save();
                ctx.translate(mx, my);
                if (isAgainstRoute) {
                  ctx.strokeStyle = '#F43F5E';
                  ctx.lineWidth = 2;
                  ctx.beginPath();
                  ctx.moveTo(-3.5, -3.5);
                  ctx.lineTo(3.5, 3.5);
                  ctx.moveTo(3.5, -3.5);
                  ctx.lineTo(-3.5, 3.5);
                  ctx.stroke();
                } else {
                  ctx.rotate(ang);
                  ctx.beginPath();
                  ctx.moveTo(5.5, 0);
                  ctx.lineTo(-4, -3.5);
                  ctx.lineTo(-2, 0);
                  ctx.lineTo(-4, 3.5);
                  ctx.closePath();
                  ctx.fillStyle = arrowColor;
                  ctx.fill();
                }
                ctx.restore();
              }

              // Marca discreta roja (X) en el extremo prohibido de entrada en contra
              if (!isAgainstRoute && sLen > 24 && sEnd.x >= 0 && sEnd.x <= w && sEnd.y >= 0 && sEnd.y <= h) {
                ctx.save();
                ctx.beginPath();
                ctx.arc(sEnd.x, sEnd.y, 4.2, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(244, 63, 94, 0.85)';
                ctx.fill();
                ctx.restore();
              }
            } else if (st.roadClass === 'track') {
              ctx.setLineDash([5, 5]);
              ctx.lineWidth = 2.5;
              ctx.strokeStyle = 'rgba(217, 119, 6, 0.55)';
              ctx.stroke();
            } else if (st.roadClass === 'main') {
              ctx.lineWidth = 3;
              ctx.strokeStyle =
                st.slope === 'up'
                  ? 'rgba(16, 185, 129, 0.42)'
                  : 'rgba(2, 132, 199, 0.38)';
              ctx.stroke();
            }
            ctx.restore();
          }
        }

        // Draw cached road polyline (split into traveled vs remaining) or direct GPS guide line
        var selectedPin = CFG.selectedPlaceId
          ? CFG.pins.find(function(p) { return p.id === CFG.selectedPlaceId; })
          : null;
        if (selectedPin) {
          if (Array.isArray(CFG.routeCoordinates) && CFG.routeCoordinates.length > 1) {
            var segIdx = Math.max(0, Math.min(CFG.routeCoordinates.length - 2, CFG.snappedSegmentIndex || 0));
            var snapPt = CFG.snappedRoutePoint ? toScreen(CFG.snappedRoutePoint.latitude, CFG.snappedRoutePoint.longitude) : null;

            // 1. Tramo ya recorrido en gris/pizarra discreto
            if (CFG.navActive && snapPt) {
              ctx.save();
              ctx.lineCap = 'round';
              ctx.lineJoin = 'round';
              ctx.beginPath();
              for (var tIdx = 0; tIdx <= segIdx; tIdx++) {
                var tp = toScreen(CFG.routeCoordinates[tIdx][0], CFG.routeCoordinates[tIdx][1]);
                if (tIdx === 0) ctx.moveTo(tp.x, tp.y);
                else ctx.lineTo(tp.x, tp.y);
              }
              ctx.lineTo(snapPt.x, snapPt.y);
              ctx.lineWidth = 5;
              ctx.strokeStyle = CFG.darkMode ? 'rgba(148, 163, 184, 0.45)' : 'rgba(100, 116, 139, 0.45)';
              ctx.stroke();
              ctx.restore();
            }

            // 2. Tramo restante por delante siguiendo exactamente la carretera/calle
            ctx.save();
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            if (CFG.navActive && snapPt) {
              ctx.moveTo(snapPt.x, snapPt.y);
              for (var fIdx = segIdx + 1; fIdx < CFG.routeCoordinates.length; fIdx++) {
                var fp = toScreen(CFG.routeCoordinates[fIdx][0], CFG.routeCoordinates[fIdx][1]);
                ctx.lineTo(fp.x, fp.y);
              }
            } else {
              for (var rIdx = 0; rIdx < CFG.routeCoordinates.length; rIdx++) {
                var rp = toScreen(CFG.routeCoordinates[rIdx][0], CFG.routeCoordinates[rIdx][1]);
                if (rIdx === 0) ctx.moveTo(rp.x, rp.y);
                else ctx.lineTo(rp.x, rp.y);
              }
            }
            ctx.lineWidth = 7.5;
            ctx.strokeStyle = '#064E3B';
            ctx.stroke();
            ctx.lineWidth = 4.2;
            ctx.strokeStyle = '#34D399';
            ctx.stroke();
            ctx.restore();

            // 3. Puntito guía fijo sobre la carretera/ruta donde se encuentra el viajero
            if (snapPt) {
              if (CFG.userLocation) {
                var rawUPt = toScreen(CFG.userLocation.latitude, CFG.userLocation.longitude);
                if (Math.hypot(rawUPt.x - snapPt.x, rawUPt.y - snapPt.y) > 8) {
                  ctx.save();
                  ctx.beginPath();
                  ctx.setLineDash([3, 3]);
                  ctx.moveTo(rawUPt.x, rawUPt.y);
                  ctx.lineTo(snapPt.x, snapPt.y);
                  ctx.lineWidth = 1.5;
                  ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)';
                  ctx.stroke();
                  ctx.restore();
                }
              }

              ctx.save();
              ctx.beginPath();
              ctx.arc(snapPt.x, snapPt.y, 13, 0, Math.PI * 2);
              ctx.fillStyle = 'rgba(251, 191, 36, 0.28)';
              ctx.fill();

              ctx.beginPath();
              ctx.arc(snapPt.x, snapPt.y, 6.5, 0, Math.PI * 2);
              ctx.fillStyle = '#FBBF24';
              ctx.fill();
              ctx.lineWidth = 2.2;
              ctx.strokeStyle = '#FFFFFF';
              ctx.stroke();
              ctx.restore();
            }

            // 4. Marcador del próximo giro/intersección en la vía
            if (CFG.navActive && CFG.nextTurnPoint) {
              var ntPt = toScreen(CFG.nextTurnPoint.latitude, CFG.nextTurnPoint.longitude);
              ctx.save();
              ctx.beginPath();
              ctx.arc(ntPt.x, ntPt.y, 5.5, 0, Math.PI * 2);
              ctx.fillStyle = '#FFFFFF';
              ctx.fill();
              ctx.lineWidth = 2.5;
              ctx.strokeStyle = '#F5A623';
              ctx.stroke();
              ctx.restore();
            }
          } else {
            var origin = CFG.userLocation || { latitude: -6.8659, longitude: -78.1449 };
            var oPt = toScreen(origin.latitude, origin.longitude);
            var dPt = toScreen(selectedPin.latitude, selectedPin.longitude);

            ctx.save();
            ctx.beginPath();
            ctx.setLineDash([8, 6]);
            ctx.moveTo(oPt.x, oPt.y);
            ctx.lineTo(dPt.x, dPt.y);
            ctx.lineWidth = 4;
            ctx.strokeStyle = '#10B981';
            ctx.stroke();

            // Puntito guía en el punto de partida actual
            ctx.beginPath();
            ctx.setLineDash([]);
            ctx.arc(oPt.x, oPt.y, 7, 0, Math.PI * 2);
            ctx.fillStyle = '#FBBF24';
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#FFFFFF';
            ctx.stroke();
            ctx.restore();
          }
        }

        // Draw place markers
        hitTargets = [];
        for (var i = 0; i < CFG.pins.length; i++) {
          var pin = CFG.pins[i];
          var pt = toScreen(pin.latitude, pin.longitude);
          var isSel = CFG.selectedPlaceId === pin.id;
          var r = isSel ? 11 : 8;

          ctx.save();
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, r + 3, 0, Math.PI * 2);
          ctx.fillStyle = isSel ? 'rgba(245,166,35,0.32)' : 'rgba(16,124,83,0.25)';
          ctx.fill();

          ctx.beginPath();
          ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
          ctx.fillStyle = isSel ? '#F5A623' : '#0F5C41';
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = '#FFFFFF';
          ctx.stroke();

          ctx.font = (isSel ? '800 12px' : '700 11px') + ' sans-serif';
          var textW = ctx.measureText(pin.nombre).width;
          var bx = pt.x - textW / 2 - 6;
          var by = pt.y + r + 5;
          ctx.fillStyle = CFG.darkMode ? 'rgba(10,20,16,0.88)' : 'rgba(255,255,255,0.92)';
          ctx.beginPath();
          if (ctx.roundRect) {
            ctx.roundRect(bx, by, textW + 12, 20, 6);
          } else {
            ctx.rect(bx, by, textW + 12, 20);
          }
          ctx.fill();
          ctx.strokeStyle = isSel ? '#F5A623' : 'rgba(15,92,65,0.28)';
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.fillStyle = CFG.darkMode ? '#F9FAFB' : '#111827';
          ctx.textBaseline = 'middle';
          ctx.textAlign = 'center';
          ctx.fillText(pin.nombre, pt.x, by + 10);
          ctx.restore();

          hitTargets.push({ id: pin.id, x: pt.x, y: pt.y, r: 24 });
        }

        // Draw live vehicle / user GPS marker
        if (CFG.userLocation) {
          var uPt = toScreen(CFG.userLocation.latitude, CFG.userLocation.longitude);
          ctx.save();
          ctx.translate(uPt.x, uPt.y);

          ctx.beginPath();
          ctx.arc(0, 0, CFG.navActive ? 18 : 14, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
          ctx.fill();

          if (CFG.navActive) {
            var rad = ((CFG.userHeading || 0) * Math.PI) / 180;
            ctx.rotate(rad);
            ctx.beginPath();
            ctx.moveTo(0, -11);
            ctx.lineTo(8, 8);
            ctx.lineTo(0, 4);
            ctx.lineTo(-8, 8);
            ctx.closePath();
            ctx.fillStyle = '#0284C7';
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#FFFFFF';
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, 7, 0, Math.PI * 2);
            ctx.fillStyle = '#0284C7';
            ctx.fill();
            ctx.lineWidth = 2.5;
            ctx.strokeStyle = '#FFFFFF';
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      var dragging = false;
      var moved = false;
      var lastX = 0;
      var lastY = 0;

      function panBy(dx, dy) {
        var tileZ = Math.min(14, Math.max(11, Math.round(zoom)));
        var scale = Math.pow(2, zoom - tileZ);
        var centerPx = worldPixel(centerLat, centerLng, tileZ);
        var nextX = (centerPx.x - dx / scale) / TILE_SIZE;
        var nextY = (centerPx.y - dy / scale) / TILE_SIZE;
        centerLng = x2lon(nextX, tileZ);
        centerLat = y2lat(nextY, tileZ);
        draw();
      }

      canvas.addEventListener('pointerdown', function(e) {
        dragging = true;
        moved = false;
        lastX = e.clientX;
        lastY = e.clientY;
      });
      window.addEventListener('pointermove', function(e) {
        if (!dragging) return;
        var dx = e.clientX - lastX;
        var dy = e.clientY - lastY;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
          moved = true;
          autoFollow = false;
        }
        lastX = e.clientX;
        lastY = e.clientY;
        panBy(dx, dy);
      });
      window.addEventListener('pointerup', function(e) {
        if (!dragging) return;
        dragging = false;
        if (!moved) {
          var rect = canvas.getBoundingClientRect();
          var px = e.clientX - rect.left;
          var py = e.clientY - rect.top;
          for (var i = hitTargets.length - 1; i >= 0; i--) {
            var t = hitTargets[i];
            var dist = Math.hypot(px - t.x, py - t.y);
            if (dist <= t.r) {
              CFG.selectedPlaceId = t.id;
              postSelect(t.id);
              draw();
              break;
            }
          }
        }
      });

      canvas.addEventListener('wheel', function(e) {
        e.preventDefault();
        zoom = Math.max(minZoom, Math.min(maxZoom, zoom + (e.deltaY < 0 ? 0.5 : -0.5)));
        draw();
      }, { passive: false });

      document.getElementById('zoomInBtn').addEventListener('click', function() {
        zoom = Math.min(maxZoom, zoom + 1);
        draw();
      });
      document.getElementById('zoomOutBtn').addEventListener('click', function() {
        zoom = Math.max(minZoom, zoom - 1);
        draw();
      });
      document.getElementById('centerBtn').addEventListener('click', function() {
        var target = CFG.userLocation || CFG.center;
        autoFollow = Boolean(CFG.userLocation);
        centerLat = target.latitude;
        centerLng = target.longitude;
        zoom = CFG.userLocation ? 14 : 12;
        draw();
      });

      window.addEventListener('resize', resize);
      resize();
    })();
  </script>
</body>
</html>`;
}

export async function prepareNativeOfflineMapFile(params: {
  pins: OfflinePlacePin[];
  selectedPlaceId: string | null;
  userLocation: GeoPoint | null;
  userHeading?: number | null;
  routeCoordinates?: [number, number][] | null;
  snappedRoutePoint?: GeoPoint | null;
  snappedSegmentIndex?: number;
  nextTurnPoint?: GeoPoint | null;
  streets?: OfflineStreetWay[];
  showTrafficDirections?: boolean;
  styleId?: OfflineMapStyleId;
  navActive?: boolean;
  darkMode: boolean;
  isEn: boolean;
  preferLocalTiles: boolean;
}): Promise<string> {
  const html = buildOfflineMapViewerHtml(params);
  if (Platform.OS === 'web') {
    return html;
  }

  const mapDir = getNativeMapDir();
  if (!mapDir.exists) {
    mapDir.create({ intermediates: true, idempotent: true });
  }
  const htmlFile = new File(mapDir, 'map.html');
  htmlFile.create({ intermediates: true, overwrite: true });
  await htmlFile.write(html);
  return htmlFile.uri;
}
