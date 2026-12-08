import { Platform, UIManager } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  OfflineMapMetadata,
  OfflineMapProgress,
  OfflineMapRadiusKm,
  OfflineMapStyleId,
  OfflineStreetWay,
} from '../types/models';
import {
  CELENDIN_CENTER,
  getBoundingBoxForRadius,
  type GeoPoint,
} from '../utils/offlineMapMath';
import type { OfflinePlacePin } from './offlineMapStorage';

const MAPLIBRE_META_KEY = '@celendin_explore_maplibre_meta_v1';

// Estilos sin API Key compatibles con MapLibre GL Native
export const MAPLIBRE_STREETS_STYLE_URL =
  'https://tiles.openfreemap.org/styles/liberty';

export const MAPLIBRE_SATELLITE_STYLE = {
  version: 8,
  sources: {
    esri: {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      attribution: 'Esri World Imagery',
    },
  },
  layers: [
    {
      id: 'esri-sat-layer',
      type: 'raster',
      source: 'esri',
    },
  ],
} as const;

export function getMapLibreStyle(styleId: OfflineMapStyleId): string | object {
  if (styleId === 'esri_sat') {
    return MAPLIBRE_SATELLITE_STYLE;
  }
  return MAPLIBRE_STREETS_STYLE_URL;
}

export function isMapLibreNativeAvailable(): boolean {
  if (Platform.OS === 'web') return false;
  try {
    const viewConfig =
      UIManager.getViewManagerConfig?.('MLRNMapView') ??
      UIManager.getViewManagerConfig?.('RCTMLRNMapView');
    if (!viewConfig) return false;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('@maplibre/maplibre-react-native');
    return Boolean(mod && mod.Map && mod.Camera && mod.OfflineManager);
  } catch {
    return false;
  }
}

export function getMapLibreModule():
  | typeof import('@maplibre/maplibre-react-native')
  | null {
  if (!isMapLibreNativeAvailable()) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('@maplibre/maplibre-react-native') as typeof import('@maplibre/maplibre-react-native');
  } catch {
    return null;
  }
}

export async function loadMapLibreMetadata(): Promise<OfflineMapMetadata | null> {
  try {
    const raw = await AsyncStorage.getItem(MAPLIBRE_META_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<OfflineMapMetadata> | null;
    if (!parsed || !parsed.downloaded) return null;
    return {
      downloaded: true,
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
      zooms: Array.isArray(parsed.zooms) ? parsed.zooms : [11, 12, 13, 14, 15],
    };
  } catch {
    return null;
  }
}

export async function downloadMapLibreOfflinePack(options: {
  radiusKm: OfflineMapRadiusKm;
  styleId: OfflineMapStyleId;
  onProgress?: (progress: OfflineMapProgress) => void;
  shouldCancel?: () => boolean;
}): Promise<{
  ok: boolean;
  cancelled?: boolean;
  metadata?: OfflineMapMetadata;
  error?: string;
}> {
  const mod = getMapLibreModule();
  if (!mod) {
    return {
      ok: false,
      error:
        'MapLibre Nativo requiere la APK compilada (no está disponible en Expo Go ni Web).',
    };
  }

  const { OfflineManager } = mod;
  const box = getBoundingBoxForRadius(CELENDIN_CENTER, options.radiusKm);
  // MapLibre bounds: [west, south, east, north]
  const bounds: [number, number, number, number] = [
    box.minLon,
    box.minLat,
    box.maxLon,
    box.maxLat,
  ];

  // Limpiar packs anteriores para no duplicar almacenamiento
  try {
    const existing = await OfflineManager.getPacks();
    for (const pack of existing) {
      if (pack?.id) {
        await OfflineManager.deletePack(pack.id);
      }
    }
  } catch {
    // Ignorar error al limpiar packs previos
  }

  return new Promise((resolve) => {
    let settled = false;
    let createdPackId: string | null = null;

    const finish = (result: {
      ok: boolean;
      cancelled?: boolean;
      metadata?: OfflineMapMetadata;
      error?: string;
    }) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    const styleSpec =
      options.styleId === 'esri_sat'
        ? JSON.stringify(MAPLIBRE_SATELLITE_STYLE)
        : MAPLIBRE_STREETS_STYLE_URL;

    OfflineManager.createPack(
      {
        mapStyle: styleSpec,
        bounds,
        minZoom: 11,
        maxZoom: 15,
        metadata: {
          radiusKm: options.radiusKm,
          styleId: options.styleId,
          region: 'Celendin',
        },
      },
      async (pack, status) => {
        if (pack?.id) createdPackId = pack.id;
        if (options.shouldCancel?.()) {
          if (createdPackId) {
            try {
              await OfflineManager.deletePack(createdPackId);
            } catch {
              // ignore
            }
          }
          finish({ ok: false, cancelled: true });
          return;
        }

        const completed = Number(status?.completedResourceCount) || 0;
        const total = Math.max(
          completed,
          Number(status?.requiredResourceCount) || 1
        );
        const bytes = Number(status?.completedResourceSize) || 0;

        options.onProgress?.({ completed, total, bytes });

        if (status?.state === 'complete') {
          const metadata: OfflineMapMetadata = {
            downloaded: true,
            radiusKm: options.radiusKm,
            styleId: options.styleId,
            tileCount: completed,
            totalRequestedTiles: total,
            downloadedBytes: bytes,
            downloadedAt: new Date().toISOString(),
            centerLat: CELENDIN_CENTER.latitude,
            centerLng: CELENDIN_CENTER.longitude,
            zooms: [11, 12, 13, 14, 15],
          };
          await AsyncStorage.setItem(
            MAPLIBRE_META_KEY,
            JSON.stringify(metadata)
          );
          finish({ ok: true, metadata });
        }
      },
      (_pack, err) => {
        finish({
          ok: false,
          error:
            err?.message ||
            'No se pudo descargar el paquete vectorial de Celendín.',
        });
      }
    ).catch((e: unknown) => {
      finish({
        ok: false,
        error:
          e instanceof Error
            ? e.message
            : 'Error al iniciar la descarga offline en MapLibre.',
      });
    });
  });
}

export async function clearMapLibreOfflinePacks(): Promise<void> {
  try {
    await AsyncStorage.removeItem(MAPLIBRE_META_KEY);
  } catch {
    // ignore
  }
  const mod = getMapLibreModule();
  if (!mod) return;
  try {
    const packs = await mod.OfflineManager.getPacks();
    for (const pack of packs) {
      if (pack?.id) {
        await mod.OfflineManager.deletePack(pack.id);
      }
    }
  } catch {
    // ignore
  }
}

export function buildPlacesGeoJson(
  pins: readonly OfflinePlacePin[],
  selectedPlaceId: string | null
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: 'FeatureCollection',
    features: pins.map((pin) => ({
      type: 'Feature',
      id: pin.id,
      properties: {
        id: pin.id,
        nombre: pin.nombre,
        categoria: pin.categoria,
        selected: pin.id === selectedPlaceId ? 1 : 0,
      },
      geometry: {
        type: 'Point',
        coordinates: [pin.longitude, pin.latitude],
      },
    })),
  };
}

export function buildRouteGeoJson(
  routeCoordinates: readonly [number, number][] | null,
  snappedSegmentIndex: number
): {
  traveled: GeoJSON.FeatureCollection<GeoJSON.LineString>;
  remaining: GeoJSON.FeatureCollection<GeoJSON.LineString>;
} {
  if (!routeCoordinates || routeCoordinates.length < 2) {
    return {
      traveled: { type: 'FeatureCollection', features: [] },
      remaining: { type: 'FeatureCollection', features: [] },
    };
  }

  const splitIdx = Math.max(
    0,
    Math.min(routeCoordinates.length - 1, snappedSegmentIndex)
  );
  const toLngLat = (pt: readonly [number, number]): [number, number] => [
    pt[1],
    pt[0],
  ];

  const traveledCoords =
    splitIdx >= 1 ? routeCoordinates.slice(0, splitIdx + 1).map(toLngLat) : [];
  const remainingCoords = routeCoordinates.slice(splitIdx).map(toLngLat);

  return {
    traveled: {
      type: 'FeatureCollection',
      features:
        traveledCoords.length >= 2
          ? [
              {
                type: 'Feature',
                properties: {},
                geometry: { type: 'LineString', coordinates: traveledCoords },
              },
            ]
          : [],
    },
    remaining: {
      type: 'FeatureCollection',
      features:
        remainingCoords.length >= 2
          ? [
              {
                type: 'Feature',
                properties: {},
                geometry: { type: 'LineString', coordinates: remainingCoords },
              },
            ]
          : [],
    },
  };
}

export function buildFallbackRouteGeoJson(
  origin: GeoPoint | null,
  destination: OfflinePlacePin | null
): GeoJSON.FeatureCollection<GeoJSON.LineString> {
  if (!origin || !destination) {
    return { type: 'FeatureCollection', features: [] };
  }
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: [
            [origin.longitude, origin.latitude],
            [destination.longitude, destination.latitude],
          ],
        },
      },
    ],
  };
}

export function buildGuidePointsGeoJson(
  snappedRoutePoint: GeoPoint | null,
  nextTurnPoint: GeoPoint | null
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  const features: GeoJSON.Feature<GeoJSON.Point>[] = [];
  if (snappedRoutePoint) {
    features.push({
      type: 'Feature',
      properties: { kind: 'guide' },
      geometry: {
        type: 'Point',
        coordinates: [snappedRoutePoint.longitude, snappedRoutePoint.latitude],
      },
    });
  }
  if (nextTurnPoint) {
    features.push({
      type: 'Feature',
      properties: { kind: 'turn' },
      geometry: {
        type: 'Point',
        coordinates: [nextTurnPoint.longitude, nextTurnPoint.latitude],
      },
    });
  }
  return { type: 'FeatureCollection', features };
}

export function buildStreetsGeoJson(
  streets: readonly OfflineStreetWay[]
): {
  lines: GeoJSON.FeatureCollection<GeoJSON.LineString>;
  labels: GeoJSON.FeatureCollection<GeoJSON.Point>;
} {
  const lines: GeoJSON.Feature<GeoJSON.LineString>[] = [];
  const labels: GeoJSON.Feature<GeoJSON.Point>[] = [];

  for (const way of streets) {
    if (!way.points || way.points.length < 2) continue;
    const coords = way.points.map((p): [number, number] => [p[1], p[0]]);

    let kind: 'oneway' | 'reverse' | 'uphill' | 'downhill' | 'track' | 'two_way' =
      'two_way';
    let arrow = '';

    if (way.oneway === 'yes') {
      kind = 'oneway';
      arrow = '→';
    } else if (way.oneway === 'reverse') {
      kind = 'reverse';
      arrow = '✕';
    } else if (way.slope === 'up') {
      kind = 'uphill';
      arrow = '▲';
    } else if (way.slope === 'down') {
      kind = 'downhill';
      arrow = '▼';
    } else if (way.roadClass === 'track') {
      kind = 'track';
    }

    if (kind === 'two_way') continue;

    lines.push({
      type: 'Feature',
      properties: {
        id: way.id,
        name: way.name,
        kind,
      },
      geometry: {
        type: 'LineString',
        coordinates: coords,
      },
    });

    if (arrow) {
      const mid = coords[Math.floor(coords.length / 2)];
      labels.push({
        type: 'Feature',
        properties: {
          kind,
          label: way.name ? `${arrow} ${way.name}` : arrow,
        },
        geometry: {
          type: 'Point',
          coordinates: mid,
        },
      });
    }
  }

  return {
    lines: { type: 'FeatureCollection', features: lines },
    labels: { type: 'FeatureCollection', features: labels },
  };
}
