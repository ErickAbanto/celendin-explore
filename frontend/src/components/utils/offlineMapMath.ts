import type { OfflineMapStyleId, OfflineStreetWay } from '../types/models';

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export interface TileCoord {
  z: number;
  x: number;
  y: number;
}

export const CELENDIN_CENTER: GeoPoint = {
  latitude: -6.86543,
  longitude: -78.14547,
};

export interface OfflineRadiusPreset {
  km: 15 | 25 | 35;
  labelEs: string;
  labelEn: string;
  descEs: string;
  descEn: string;
  zooms: readonly number[];
}

export const OFFLINE_RADIUS_PRESETS: readonly OfflineRadiusPreset[] = [
  {
    km: 15,
    labelEs: '15 km · Ciudad y entorno',
    labelEn: '15 km · Town & nearby',
    descEs: 'Celendín urbano, San Isidro, Jelig y talleres.',
    descEn: 'Celendín town, San Isidro, Jelig & workshops.',
    zooms: [12, 13, 14],
  },
  {
    km: 25,
    labelEs: '25 km · Provincia completa',
    labelEn: '25 km · Full province',
    descEs: 'Incluye Huasmín, El Cornelio, Llanguat y rutas clave.',
    descEn: 'Includes Huasmín, El Cornelio, Llanguat & key routes.',
    zooms: [11, 12, 13, 14],
  },
  {
    km: 35,
    labelEs: '35 km · Cobertura extendida',
    labelEn: '35 km · Extended coverage',
    descEs: 'Cobertura amplia de vías y valles de Celendín.',
    descEn: 'Wide coverage of roads and valleys in Celendín.',
    zooms: [11, 12, 13],
  },
];

export function deg2rad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function rad2deg(rad: number): number {
  return (rad * 180) / Math.PI;
}

export function haversineDistanceKm(a: GeoPoint, b: GeoPoint): number {
  const R = 6371;
  const dLat = deg2rad(b.latitude - a.latitude);
  const dLon = deg2rad(b.longitude - a.longitude);
  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const h =
    sinLat * sinLat +
    Math.cos(deg2rad(a.latitude)) *
      Math.cos(deg2rad(b.latitude)) *
      sinLon *
      sinLon;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function computeBearingDegrees(from: GeoPoint, to: GeoPoint): number {
  const lat1 = deg2rad(from.latitude);
  const lat2 = deg2rad(to.latitude);
  const dLon = deg2rad(to.longitude - from.longitude);
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return (rad2deg(Math.atan2(y, x)) + 360) % 360;
}

export function bearingToCardinal(deg: number, isEn: boolean): string {
  const dirsEs = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
  const dirsEn = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round(deg / 45) % 8;
  return isEn ? dirsEn[idx] : dirsEs[idx];
}

export function formatDistanceLabel(km: number): string {
  if (!Number.isFinite(km) || km < 0) return '—';
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

export function lonToTileX(lon: number, zoom: number): number {
  const n = Math.pow(2, zoom);
  return Math.floor(((lon + 180) / 360) * n);
}

export function latToTileY(lat: number, zoom: number): number {
  const latRad = deg2rad(lat);
  const n = Math.pow(2, zoom);
  return Math.floor(
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n
  );
}

export function getBoundingBoxForRadius(
  center: GeoPoint,
  radiusKm: number
): { minLat: number; maxLat: number; minLon: number; maxLon: number } {
  const latDelta = radiusKm / 110.574;
  const lonDelta =
    radiusKm / (111.32 * Math.max(0.2, Math.cos(deg2rad(center.latitude))));
  return {
    minLat: center.latitude - latDelta,
    maxLat: center.latitude + latDelta,
    minLon: center.longitude - lonDelta,
    maxLon: center.longitude + lonDelta,
  };
}

export function computeTilesForRadius(
  center: GeoPoint,
  radiusKm: number,
  zooms: readonly number[],
  extraPoints: readonly GeoPoint[] = []
): TileCoord[] {
  const box = getBoundingBoxForRadius(center, radiusKm);
  let { minLat, maxLat, minLon, maxLon } = box;

  for (const pt of extraPoints) {
    if (
      Number.isFinite(pt.latitude) &&
      Number.isFinite(pt.longitude) &&
      haversineDistanceKm(center, pt) <= radiusKm + 8
    ) {
      minLat = Math.min(minLat, pt.latitude - 0.015);
      maxLat = Math.max(maxLat, pt.latitude + 0.015);
      minLon = Math.min(minLon, pt.longitude - 0.015);
      maxLon = Math.max(maxLon, pt.longitude + 0.015);
    }
  }

  const tiles: TileCoord[] = [];
  for (const z of zooms) {
    // Para zoom 14 acotamos al radio de 12 km alrededor del centro urbano y rutas principales
    const effBox =
      z >= 14
        ? getBoundingBoxForRadius(center, Math.min(radiusKm, 11))
        : { minLat, maxLat, minLon, maxLon };

    const maxIndex = Math.pow(2, z) - 1;
    const xMin = Math.max(0, lonToTileX(effBox.minLon, z));
    const xMax = Math.min(maxIndex, lonToTileX(effBox.maxLon, z));
    const yMin = Math.max(0, latToTileY(effBox.maxLat, z));
    const yMax = Math.min(maxIndex, latToTileY(effBox.minLat, z));

    for (let x = xMin; x <= xMax; x++) {
      for (let y = yMin; y <= yMax; y++) {
        tiles.push({ z, x, y });
      }
    }
  }

  return tiles;
}

export function getOsmTileUrl(
  tile: TileCoord,
  styleId: OfflineMapStyleId = 'esri_streets'
): string {
  if (styleId === 'esri_streets') {
    return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/${tile.z}/${tile.y}/${tile.x}`;
  }
  if (styleId === 'esri_sat') {
    return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${tile.z}/${tile.y}/${tile.x}`;
  }
  return `https://tile.openstreetmap.org/${tile.z}/${tile.x}/${tile.y}.png`;
}

export function getTileKey(
  tile: TileCoord,
  styleId: OfflineMapStyleId = 'esri_streets'
): string {
  return `${styleId}_${tile.z}_${tile.x}_${tile.y}`;
}

export function decodePolyline(
  encoded: string,
  precision = 6
): [number, number][] {
  const factor = Math.pow(10, precision);
  const coords: [number, number][] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let result = 0;
    let shift = 0;
    let b: number;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20 && index < encoded.length);
    const dLat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += dLat;

    result = 0;
    shift = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20 && index < encoded.length);
    const dLng = result & 1 ? ~(result >> 1) : result >> 1;
    lng += dLng;

    coords.push([lat / factor, lng / factor]);
  }
  return coords;
}

const KNOWN_CELENDIN_COORDS: Record<string, GeoPoint> = {
  'plaza-armas': { latitude: -6.86543, longitude: -78.14547 },
  'casa-sombrero': { latitude: -6.86485, longitude: -78.14625 },
  'mirador-san-isidro': { latitude: -6.86556, longitude: -78.15019 },
  'cerro-jelij': { latitude: -6.8685, longitude: -78.1045 },
  'banos-llanguat': { latitude: -6.77287, longitude: -78.19429 },
  'catarata-cornelio': { latitude: -6.79819, longitude: -78.33796 },
};

const OLC_ALPHABET = '23456789CFGHJMPQRVWX';

function encodePlusCodePrefix(lat: number, lng: number): string {
  const clampLat = Math.max(-90, Math.min(89.999999, lat)) + 90;
  const clampLng = ((((lng + 180) % 360) + 360) % 360);
  const latDeg = Math.floor(clampLat);
  const lngDeg = Math.floor(clampLng);
  return (
    OLC_ALPHABET[Math.floor(latDeg / 20)] +
    OLC_ALPHABET[Math.floor(lngDeg / 20)] +
    OLC_ALPHABET[latDeg % 20] +
    OLC_ALPHABET[lngDeg % 20]
  );
}

export function decodePlusCodeToCoords(
  raw?: string | null,
  refCenter: GeoPoint = CELENDIN_CENTER
): GeoPoint | null {
  if (!raw || typeof raw !== 'string') return null;
  const match = raw
    .toUpperCase()
    .match(/\b([23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,4})\b/);
  if (!match) return null;

  let code = match[1];
  const plusIdx = code.indexOf('+');
  let recoveredShort = false;
  if (plusIdx < 8) {
    const missing = 8 - plusIdx;
    const refPrefix = encodePlusCodePrefix(
      refCenter.latitude,
      refCenter.longitude
    );
    code = refPrefix.slice(0, missing) + code;
    recoveredShort = true;
  }

  const clean = code.replace('+', '');
  if (clean.length < 10) return null;

  let lat = -90;
  let lng = -180;
  let res = 20;
  for (let i = 0; i < 10; i += 2) {
    const vLat = OLC_ALPHABET.indexOf(clean[i]);
    const vLng = OLC_ALPHABET.indexOf(clean[i + 1]);
    if (vLat < 0 || vLng < 0) return null;
    lat += vLat * res;
    lng += vLng * res;
    res /= 20;
  }
  lat += res * 10;
  lng += res * 10;

  if (recoveredShort) {
    const halfGrid = 0.5;
    if (lat - refCenter.latitude > halfGrid) lat -= 1;
    else if (refCenter.latitude - lat > halfGrid) lat += 1;
    if (lng - refCenter.longitude > halfGrid) lng -= 1;
    else if (refCenter.longitude - lng > halfGrid) lng += 1;
  }

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return {
    latitude: Number(lat.toFixed(6)),
    longitude: Number(lng.toFixed(6)),
  };
}

export function extractCoordsFromMapInput(
  raw?: string | null
): GeoPoint | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const text = trimmed.replace(/%2C/gi, ',');

  // Google Maps embed pb format: !2d<lng>!3d<lat>
  const pb2d3d = text.match(/!2d(-?\d+\.\d+)!3d(-?\d+\.\d+)/);
  if (pb2d3d) {
    const lat = Number(pb2d3d[2]);
    const lng = Number(pb2d3d[1]);
    if (
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      Math.abs(lat) <= 90 &&
      Math.abs(lng) <= 180
    ) {
      return { latitude: lat, longitude: lng };
    }
  }

  // Google Maps embed pb format: !3d<lat>!4d<lng>
  const pb3d4d = text.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (pb3d4d) {
    const lat = Number(pb3d4d[1]);
    const lng = Number(pb3d4d[2]);
    if (
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      Math.abs(lat) <= 90 &&
      Math.abs(lng) <= 180
    ) {
      return { latitude: lat, longitude: lng };
    }
  }

  // Google Maps @lat,lng or ?q=lat,lng or plain "lat, lng"
  const pair = text.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
  if (pair) {
    const lat = Number(pair[1]);
    const lng = Number(pair[2]);
    if (
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      Math.abs(lat) <= 90 &&
      Math.abs(lng) <= 180 &&
      Math.abs(lat) > 0.01 &&
      Math.abs(lng) > 0.01
    ) {
      return { latitude: lat, longitude: lng };
    }
  }

  // Google Maps Plus Code (ej. 4R2G+P4H, Cruce Malcat, Celendín)
  return decodePlusCodeToCoords(text, CELENDIN_CENTER);
}

export function resolvePlaceCoordinates(place?: {
  id?: string;
  lat?: number | null;
  lng?: number | null;
  mapEmbedUrl?: string;
  mapsQuery?: string;
} | null): GeoPoint | null {
  if (!place) return null;
  const lat = Number(place.lat);
  const lng = Number(place.lng);
  if (
    place.lat != null &&
    place.lng != null &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) > 0.01 &&
    Math.abs(lng) > 0.01
  ) {
    return { latitude: lat, longitude: lng };
  }

  const fromEmbed = extractCoordsFromMapInput(place.mapEmbedUrl);
  if (fromEmbed) return fromEmbed;

  const fromQuery = extractCoordsFromMapInput(place.mapsQuery);
  if (fromQuery) return fromQuery;

  if (place.id && KNOWN_CELENDIN_COORDS[place.id]) {
    return KNOWN_CELENDIN_COORDS[place.id];
  }

  return null;
}

export interface GeocodedPlaceResult extends GeoPoint {
  shortLoc?: string;
  fullLoc?: string;
}

function buildCelendinAddressLabels(address?: {
  road?: string;
  suburb?: string;
  village?: string;
  hamlet?: string;
  town?: string;
  city?: string;
  county?: string;
}): { shortLoc: string; fullLoc: string } {
  const shortPart =
    address?.road ||
    address?.suburb ||
    address?.village ||
    address?.hamlet ||
    '';
  const townPart = address?.town || address?.city || address?.county || 'Celendín';
  const shortLoc = [shortPart, townPart].filter(Boolean).join(', ') || 'Celendín';
  const fullLoc = `${shortLoc} · Celendín, Cajamarca`;
  return { shortLoc, fullLoc };
}

function normalizeGeoText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const GEO_GENERIC_WORDS = new Set([
  'celendin',
  'cajamarca',
  'peru',
  'distrito',
  'provincia',
  'region',
  'caserio',
  'centro',
  'poblado',
  'de',
  'del',
  'la',
  'el',
  'los',
  'las',
  'y',
  'en',
  'a',
  'al',
  'con',
  'por',
  'para',
]);

function extractCorePlaceTokens(query: string): string[] {
  const firstSegment = query.split(',')[0] || query;
  const words = normalizeGeoText(firstSegment).split(' ').filter(Boolean);
  const specific = words.filter(
    (w) => w.length >= 3 && !GEO_GENERIC_WORDS.has(w)
  );
  return specific;
}

function candidateMatchesPlaceTokens(
  candidateText: string,
  tokens: string[]
): boolean {
  if (tokens.length === 0) return true;
  const norm = normalizeGeoText(candidateText);
  return tokens.some((tok) => norm.includes(tok));
}

export interface GoogleGeocodeResponse {
  found: boolean;
  lat?: number;
  lng?: number;
  placeLabel?: string;
}

function buildLabelsFromGooglePlaceLabel(
  rawLabel: string,
  fallbackRev?: { shortLoc: string; fullLoc: string } | null
): { shortLoc: string; fullLoc: string } {
  const withoutPlus = rawLabel
    .replace(/^[23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,4}\s*/i, '')
    .trim();
  const parts = withoutPlus
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    const locTail = parts.slice(1).join(', ').replace(/\b\d{5}\b/g, '').trim();
    if (locTail) {
      const shortLoc = /celend[ií]n/i.test(locTail)
        ? locTail
        : `${locTail}, Celendín`;
      return {
        shortLoc,
        fullLoc: `${shortLoc} · Cajamarca`,
      };
    }
  }
  return fallbackRev || { shortLoc: 'Celendín', fullLoc: 'Celendín, Cajamarca' };
}

async function fetchGoogleMapsEmbedDirect(
  query: string
): Promise<GoogleGeocodeResponse | null> {
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    // En Web navegador, el CORS bloquea fetch directo a maps.google.com; se usa el backend
    return null;
  }
  const searchQuery = /celend[ií]n|cajamarca|per[uú]/i.test(query)
    ? query
    : `${query}, Celendín, Cajamarca, Perú`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5500);
  try {
    const res = await fetch(
      `https://maps.google.com/maps?q=${encodeURIComponent(
        searchQuery
      )}&hl=es&z=15&output=embed`,
      {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0',
          'Accept-Language': 'es-PE,es;q=0.9',
        },
      }
    );
    if (!res.ok) return null;
    const html = await res.text();
    const m = html.match(
      /\[\[\[([0-9.]+),(-?\d+\.\d+),(-?\d+\.\d+)\],\[0,0,0\][^\]]*\],15,null,\[\["0x[0-9a-f]+:0x[0-9a-f]+","([^"]+)"/i
    );
    if (!m) return { found: false };
    const scale = Number(m[1]);
    const lng = Number(m[2]);
    const lat = Number(m[3]);
    const rawLabel = (m[4] || '').replace(/\\u([0-9a-fA-F]{4})/g, (_, h) =>
      String.fromCharCode(parseInt(h, 16))
    );
    if (
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      Math.abs(lat) <= 90 &&
      Math.abs(lng) <= 180 &&
      scale < 30000
    ) {
      return {
        found: true,
        lat: Number(lat.toFixed(6)),
        lng: Number(lng.toFixed(6)),
        placeLabel: rawLabel,
      };
    }
    return { found: false };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function geocodePlaceWithDetails(
  query: string,
  googleLookupFn?: (q: string) => Promise<GoogleGeocodeResponse | null>
): Promise<GeocodedPlaceResult | null> {
  const q = query.trim();
  if (!q) return null;

  const plusCoords = decodePlusCodeToCoords(q, CELENDIN_CENTER);
  if (plusCoords) {
    const rev = await reverseGeocodeCoords(
      plusCoords.latitude,
      plusCoords.longitude
    );
    return {
      ...plusCoords,
      ...(rev || { shortLoc: 'Celendín', fullLoc: 'Celendín, Cajamarca' }),
    };
  }

  const coreTokens = extractCorePlaceTokens(q);

  // 0) Buscar primero en Google Maps (encuentra sitios rurales y locales como Mamaberna, miradores, cataratas)
  const tryGoogle = async (): Promise<GeocodedPlaceResult | null> => {
    let gRes: GoogleGeocodeResponse | null = null;
    if (googleLookupFn) {
      gRes = await googleLookupFn(q).catch(() => null);
    }
    if (!gRes?.found) {
      gRes = await fetchGoogleMapsEmbedDirect(q);
    }
    if (
      gRes?.found &&
      typeof gRes.lat === 'number' &&
      typeof gRes.lng === 'number' &&
      haversineDistanceKm(CELENDIN_CENTER, {
        latitude: gRes.lat,
        longitude: gRes.lng,
      }) <= 75
    ) {
      const rev = await reverseGeocodeCoords(gRes.lat, gRes.lng);
      const labels = gRes.placeLabel
        ? buildLabelsFromGooglePlaceLabel(gRes.placeLabel, rev)
        : rev || { shortLoc: 'Celendín', fullLoc: 'Celendín, Cajamarca' };
      return {
        latitude: Number(gRes.lat.toFixed(6)),
        longitude: Number(gRes.lng.toFixed(6)),
        ...labels,
      };
    }
    return null;
  };

  const googleMatch = await tryGoogle();
  if (googleMatch) return googleMatch;

  const nominatimHeaders = {
    'User-Agent': 'AppTurismoCelendin/1.0 (+https://celendin-explore.onrender.com)',
  };

  const tryNominatim = async (
    searchQuery: string,
    boundedCelendin: boolean
  ): Promise<GeocodedPlaceResult | null> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const boxParam = boundedCelendin
        ? '&viewbox=-78.42,-6.58,-77.88,-7.15&bounded=1'
        : '';
      const url =
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(searchQuery)}` +
        `&format=json&addressdetails=1&limit=5&countrycodes=pe${boxParam}`;
      const res = await fetch(url, {
        signal: controller.signal,
        headers: nominatimHeaders,
      });
      if (!res.ok) return null;
      const rows = (await res.json()) as Array<{
        lat?: string;
        lon?: string;
        class?: string;
        type?: string;
        name?: string;
        display_name?: string;
        address?: Record<string, string | undefined>;
      }>;
      for (const row of rows || []) {
        // Nunca aceptar centroides administrativos de distrito/provincia si buscamos un lugar específico
        if (
          coreTokens.length > 0 &&
          row.class === 'boundary' &&
          row.type === 'administrative'
        ) {
          continue;
        }
        const labelBlob = `${row.name || ''} ${row.display_name || ''}`;
        if (!candidateMatchesPlaceTokens(labelBlob, coreTokens)) {
          continue;
        }
        const lat = Number(row.lat);
        const lng = Number(row.lon);
        if (
          Number.isFinite(lat) &&
          Number.isFinite(lng) &&
          haversineDistanceKm(CELENDIN_CENTER, { latitude: lat, longitude: lng }) <= 60
        ) {
          const labels = buildCelendinAddressLabels(row.address);
          return {
            latitude: Number(lat.toFixed(6)),
            longitude: Number(lng.toFixed(6)),
            ...labels,
          };
        }
      }
      return null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  };

  // 1) Consulta exacta con contexto de Celendín
  const exact = await tryNominatim(q, false);
  if (exact) return exact;

  // 2) Consulta acotada al cuadrante de la provincia de Celendín (tolera nombres rurales)
  const cleanName = q.replace(/,?\s*celend[ií]n.*$/i, '').trim() || q;
  const bounded = await tryNominatim(cleanName, true);
  if (bounded) return bounded;

  // 3) Fallback Photon (OSM fuzzy search centrado en Celendín, validando coincidencia de nombre)
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(
      `${cleanName} Celendin`
    )}&lat=${CELENDIN_CENTER.latitude}&lon=${CELENDIN_CENTER.longitude}&limit=5`;
    const res = await fetch(photonUrl, { signal: controller.signal });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      features?: Array<{
        geometry?: { coordinates?: [number, number] };
        properties?: {
          street?: string;
          district?: string;
          city?: string;
          name?: string;
          osm_key?: string;
        };
      }>;
    };
    for (const feat of data?.features || []) {
      const props = feat?.properties;
      if (coreTokens.length > 0 && props?.osm_key === 'boundary') {
        continue;
      }
      const labelBlob = `${props?.name || ''} ${props?.street || ''} ${props?.district || ''}`;
      if (!candidateMatchesPlaceTokens(labelBlob, coreTokens)) {
        continue;
      }
      const coords = feat?.geometry?.coordinates;
      if (coords && coords.length >= 2) {
        const lng = Number(coords[0]);
        const lat = Number(coords[1]);
        if (
          Number.isFinite(lat) &&
          Number.isFinite(lng) &&
          haversineDistanceKm(CELENDIN_CENTER, { latitude: lat, longitude: lng }) <= 60
        ) {
          const labels = buildCelendinAddressLabels({
            road: props?.street || props?.name,
            suburb: props?.district,
            town: props?.city || 'Celendín',
          });
          return {
            latitude: Number(lat.toFixed(6)),
            longitude: Number(lng.toFixed(6)),
            ...labels,
          };
        }
      }
    }
  } catch {
    // Ignore Photon errors
  } finally {
    clearTimeout(timer);
  }

  return null;
}

export async function geocodePlaceByQuery(
  query: string
): Promise<GeoPoint | null> {
  const res = await geocodePlaceWithDetails(query);
  return res ? { latitude: res.latitude, longitude: res.longitude } : null;
}

export async function reverseGeocodeCoords(
  latitude: number,
  longitude: number
): Promise<{ shortLoc: string; fullLoc: string } | null> {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const url =
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}` +
      `&addressdetails=1&zoom=16`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'AppTurismoCelendin/1.0 (+https://celendin-explore.onrender.com)',
      },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      address?: Record<string, string | undefined>;
    };
    if (!data?.address) return null;
    return buildCelendinAddressLabels(data.address);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function computeTouristZoneViewport(points: readonly GeoPoint[]): {
  center: GeoPoint;
  zoom: number;
  spanKm: number;
} {
  if (!points || points.length === 0) {
    return { center: CELENDIN_CENTER, zoom: 12, spanKm: 25 };
  }

  let minLat = points[0].latitude;
  let maxLat = points[0].latitude;
  let minLon = points[0].longitude;
  let maxLon = points[0].longitude;

  for (const pt of points) {
    if (pt.latitude < minLat) minLat = pt.latitude;
    if (pt.latitude > maxLat) maxLat = pt.latitude;
    if (pt.longitude < minLon) minLon = pt.longitude;
    if (pt.longitude > maxLon) maxLon = pt.longitude;
  }

  const center: GeoPoint = {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLon + maxLon) / 2,
  };

  const spanKm = haversineDistanceKm(
    { latitude: minLat, longitude: minLon },
    { latitude: maxLat, longitude: maxLon }
  );

  const zoom = spanKm > 28 ? 11 : spanKm > 12 ? 12 : 13;
  return { center, zoom, spanKm };
}

export interface RouteProjectionResult {
  snappedPoint: GeoPoint;
  segmentIndex: number;
  distanceFromRouteKm: number;
  remainingKm: number;
  traveledKm: number;
  progressRatio: number;
}

export function projectPointOntoRoute(
  userPos: GeoPoint,
  routeCoords: readonly [number, number][] | undefined,
  destination: GeoPoint
): RouteProjectionResult {
  if (!routeCoords || routeCoords.length < 2) {
    const directKm = haversineDistanceKm(userPos, destination);
    return {
      snappedPoint: userPos,
      segmentIndex: 0,
      distanceFromRouteKm: 0,
      remainingKm: directKm,
      traveledKm: 0,
      progressRatio: 0,
    };
  }

  const cosLat = Math.max(0.2, Math.cos(deg2rad(userPos.latitude)));
  let bestSeg = 0;
  let bestProj: GeoPoint = {
    latitude: routeCoords[0][0],
    longitude: routeCoords[0][1],
  };
  let minDistKm = Infinity;

  for (let i = 0; i < routeCoords.length - 1; i++) {
    const aLat = routeCoords[i][0];
    const aLng = routeCoords[i][1];
    const bLat = routeCoords[i + 1][0];
    const bLng = routeCoords[i + 1][1];

    const abX = (bLng - aLng) * cosLat;
    const abY = bLat - aLat;
    const apX = (userPos.longitude - aLng) * cosLat;
    const apY = userPos.latitude - aLat;
    const abLenSq = abX * abX + abY * abY;

    const t =
      abLenSq > 1e-12
        ? Math.max(0, Math.min(1, (apX * abX + apY * abY) / abLenSq))
        : 0;

    const proj: GeoPoint = {
      latitude: aLat + t * (bLat - aLat),
      longitude: aLng + t * (bLng - aLng),
    };
    const dist = haversineDistanceKm(userPos, proj);
    if (dist < minDistKm) {
      minDistKm = dist;
      bestSeg = i;
      bestProj = proj;
    }
  }

  // Si el vehículo se desvió > 2.5 km de la vía guardada, usar distancia directa
  if (minDistKm > 2.5) {
    const directKm = haversineDistanceKm(userPos, destination);
    return {
      snappedPoint: bestProj,
      segmentIndex: bestSeg,
      distanceFromRouteKm: minDistKm,
      remainingKm: directKm,
      traveledKm: 0,
      progressRatio: 0,
    };
  }

  let traveledKm = 0;
  for (let i = 0; i < bestSeg; i++) {
    traveledKm += haversineDistanceKm(
      { latitude: routeCoords[i][0], longitude: routeCoords[i][1] },
      { latitude: routeCoords[i + 1][0], longitude: routeCoords[i + 1][1] }
    );
  }
  traveledKm += haversineDistanceKm(
    { latitude: routeCoords[bestSeg][0], longitude: routeCoords[bestSeg][1] },
    bestProj
  );

  let remainingKm = haversineDistanceKm(bestProj, {
    latitude: routeCoords[bestSeg + 1][0],
    longitude: routeCoords[bestSeg + 1][1],
  });
  for (let i = bestSeg + 1; i < routeCoords.length - 1; i++) {
    remainingKm += haversineDistanceKm(
      { latitude: routeCoords[i][0], longitude: routeCoords[i][1] },
      { latitude: routeCoords[i + 1][0], longitude: routeCoords[i + 1][1] }
    );
  }

  const totalKm = traveledKm + remainingKm;
  const progressRatio =
    totalKm > 0.01 ? Math.max(0, Math.min(1, traveledKm / totalKm)) : 0;

  return {
    snappedPoint: bestProj,
    segmentIndex: bestSeg,
    distanceFromRouteKm: minDistKm,
    remainingKm,
    traveledKm,
    progressRatio,
  };
}

export function estimateRemainingMinutes(
  remainingKm: number,
  currentSpeedMps?: number | null,
  baseDurationSec?: number,
  baseDistanceMeters?: number,
  isRoadDistance = false
): number {
  if (!Number.isFinite(remainingKm) || remainingKm <= 0.05) return 0;

  // Velocidad base realista en carro por sierra/trocha de Celendín:
  // - Con OSRM: duración * 1.25
  // - Sin OSRM (offline Haversine): distancia * 1.45 a 30 km/h promedio
  let avgKmh = 30;
  let effectiveDistKm = isRoadDistance ? remainingKm : remainingKm * 1.45;

  if (
    baseDurationSec &&
    baseDistanceMeters &&
    baseDurationSec > 0 &&
    baseDistanceMeters > 200
  ) {
    const adjustedDurationSec = baseDurationSec * 1.25;
    avgKmh = Math.min(55, Math.max(15, (baseDistanceMeters / adjustedDurationSec) * 3.6));
    effectiveDistKm = remainingKm;
  }

  // Si el vehículo está en movimiento real (> 8 km/h), ponderar velocidad actual
  const speedKmh =
    currentSpeedMps != null && Number.isFinite(currentSpeedMps) && currentSpeedMps > 2.2
      ? Math.min(75, currentSpeedMps * 3.6)
      : null;

  const effectiveKmh = speedKmh ? speedKmh * 0.55 + avgKmh * 0.45 : avgKmh;
  return Math.max(1, Math.round((effectiveDistKm / effectiveKmh) * 60));
}

export function formatDurationCompact(minutes: number, isEn: boolean): string {
  if (minutes <= 0) return isEn ? 'Arrived' : 'Llegaste';
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h} h ${m} min` : `${h} h`;
}

export function formatDurationLong(minutes: number, isEn: boolean): string {
  if (minutes <= 0) return isEn ? 'less than 1 minute' : 'menos de 1 minuto';
  if (minutes < 60) {
    if (minutes === 1) return isEn ? '1 minute' : '1 minuto';
    return isEn ? `${minutes} minutes` : `${minutes} minutos`;
  }
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const hWord =
    h === 1 ? (isEn ? '1 hour' : '1 hora') : isEn ? `${h} hours` : `${h} horas`;
  if (m === 0) return hWord;
  const mWord =
    m === 1 ? (isEn ? '1 minute' : '1 minuto') : isEn ? `${m} minutes` : `${m} minutos`;
  return isEn ? `${hWord} and ${mWord}` : `${hWord} y ${mWord}`;
}

export interface OsrmRouteCandidate {
  distance?: number;
  duration?: number;
  geometry?: {
    coordinates?: [number, number][];
  };
  legs?: Array<{
    steps?: Array<{
      distance?: number;
      duration?: number;
      name?: string;
      maneuver?: {
        type?: string;
        modifier?: string;
        location?: [number, number];
      };
    }>;
  }>;
}

/**
 * Selecciona la ruta más accesible y transitable (priorizando vías asfaltadas/principales
 * con mejor velocidad promedio y menos desvíos por trocha, respetando el sentido único
 * de las calles en Celendín).
 */
export function selectMostAccessibleOsrmRoute<T extends OsrmRouteCandidate>(
  routes: readonly T[]
): T | null {
  if (!Array.isArray(routes) || routes.length === 0) return null;
  if (routes.length === 1) return routes[0];

  let best = routes[0];
  let bestScore = -Infinity;

  for (const r of routes) {
    const dist = Number(r.distance) || 0;
    const dur = Math.max(1, Number(r.duration) || 1);
    const avgKmh = (dist / dur) * 3.6;
    const steps = r.legs?.[0]?.steps || [];
    const namedDist = steps.reduce(
      (acc: number, s: { name?: string; distance?: number }) => {
        const n = (s.name || '').trim();
        return n ? acc + (Number(s.distance) || 0) : acc;
      },
      0
    );
    const namedRatio = dist > 0 ? namedDist / dist : 0;
    const turnPenalty = steps.length * 0.45;
    const durationPenalty = (dur / 60) * 0.6;

    // Mayor puntaje = vía más rápida/asfaltada, con nombre de calle/carretera y menos giros en trocha
    const score = avgKmh * 1.4 + namedRatio * 20 - turnPenalty - durationPenalty;
    if (score > bestScore) {
      bestScore = score;
      best = r;
    }
  }

  return best;
}

export async function fetchOsrmCarRouteSummary(
  origin: GeoPoint,
  destination: GeoPoint
): Promise<{ distanceKm: number; durationMinutes: number } | null> {
  const url =
    `https://router.project-osrm.org/route/v1/driving/` +
    `${origin.longitude.toFixed(5)},${origin.latitude.toFixed(5)};` +
    `${destination.longitude.toFixed(5)},${destination.latitude.toFixed(5)}` +
    `?overview=false&steps=true&alternatives=true&continue_straight=true`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      routes?: OsrmRouteCandidate[];
    };
    const r = selectMostAccessibleOsrmRoute(data?.routes || []);
    if (!r || typeof r.distance !== 'number' || typeof r.duration !== 'number') {
      return null;
    }
    return {
      distanceKm: r.distance / 1000,
      durationMinutes: Math.max(1, Math.round((r.duration * 1.25) / 60)),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function formatArrivalClock(minutes: number): string {
  const arrival = new Date(Date.now() + Math.max(0, minutes) * 60000);
  return arrival.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatManeuverInstruction(
  maneuverType: string,
  modifier: string | undefined,
  roadName: string | undefined,
  isEn: boolean
): string {
  const roadSuffix = roadName?.trim()
    ? isEn
      ? ` onto ${roadName.trim()}`
      : ` por ${roadName.trim()}`
    : '';

  if (maneuverType === 'arrive') {
    return isEn ? 'Arrive at destination' : 'Llegada al destino';
  }
  if (maneuverType === 'depart') {
    return isEn
      ? `Start driving${roadSuffix}`
      : `Inicia el recorrido${roadSuffix}`;
  }
  if (maneuverType === 'roundabout' || maneuverType === 'rotary') {
    return isEn
      ? `Take the roundabout${roadSuffix}`
      : `Toma la rotonda${roadSuffix}`;
  }

  const modMapEs: Record<string, string> = {
    left: 'Gira a la izquierda',
    'sharp left': 'Gira cerrado a la izquierda',
    'slight left': 'Mantente a la izquierda',
    right: 'Gira a la derecha',
    'sharp right': 'Gira cerrado a la derecha',
    'slight right': 'Mantente a la derecha',
    uturn: 'Haz un giro en U',
    straight: 'Sigue recto',
  };
  const modMapEn: Record<string, string> = {
    left: 'Turn left',
    'sharp left': 'Sharp left',
    'slight left': 'Keep left',
    right: 'Turn right',
    'sharp right': 'Sharp right',
    'slight right': 'Keep right',
    uturn: 'Make a U-turn',
    straight: 'Continue straight',
  };

  const base = modifier
    ? (isEn ? modMapEn[modifier] : modMapEs[modifier]) ||
      (isEn ? 'Continue' : 'Continúa')
    : isEn
    ? 'Continue'
    : 'Continúa';
  return `${base}${roadSuffix}`;
}

export function checkWrongWayOnStreet(
  userPos: GeoPoint,
  userHeadingDeg: number | null | undefined,
  streets: readonly OfflineStreetWay[]
): { wrongWay: boolean; streetName: string } | null {
  if (
    userHeadingDeg == null ||
    !Number.isFinite(userHeadingDeg) ||
    !streets ||
    streets.length === 0
  ) {
    return null;
  }

  const hRad = deg2rad(userHeadingDeg);
  const hx = Math.sin(hRad);
  const hy = Math.cos(hRad);
  const cosLat = Math.max(0.2, Math.cos(deg2rad(userPos.latitude)));

  let bestStreet: OfflineStreetWay | null = null;
  let bestDistKm = Infinity;
  let bestDot = 0;

  for (const st of streets) {
    if (st.oneway === 'no' || st.points.length < 2) continue;
    const isRev = st.oneway === 'reverse';
    for (let i = 0; i < st.points.length - 1; i++) {
      const a = isRev ? st.points[i + 1] : st.points[i];
      const b = isRev ? st.points[i] : st.points[i + 1];
      const mid: GeoPoint = {
        latitude: (a[0] + b[0]) / 2,
        longitude: (a[1] + b[1]) / 2,
      };
      const d = haversineDistanceKm(userPos, mid);
      if (d < 0.028 && d < bestDistKm) {
        const dx = (b[1] - a[1]) * cosLat;
        const dy = b[0] - a[0];
        const len = Math.hypot(dx, dy);
        if (len > 1e-8) {
          const dot = (dx / len) * hx + (dy / len) * hy;
          bestDistKm = d;
          bestStreet = st;
          bestDot = dot;
        }
      }
    }
  }

  if (bestStreet && bestDot < -0.55) {
    return {
      wrongWay: true,
      streetName: bestStreet.name || 'esta calle',
    };
  }
  return null;
}

export function findNearestDrivableStreetHint(
  origin: GeoPoint,
  destination: GeoPoint,
  streets: readonly OfflineStreetWay[],
  isEn: boolean
): string | null {
  if (!streets || streets.length === 0) return null;

  const cosLat = Math.max(0.2, Math.cos(deg2rad(origin.latitude)));
  const destDx = (destination.longitude - origin.longitude) * cosLat;
  const destDy = destination.latitude - origin.latitude;
  const destLen = Math.hypot(destDx, destDy);
  if (destLen < 1e-8) return null;
  const ux = destDx / destLen;
  const uy = destDy / destLen;

  let bestName = '';
  let bestScore = -Infinity;

  for (const st of streets) {
    if (st.points.length < 2) continue;
    const isRev = st.oneway === 'reverse';
    const a = isRev ? st.points[st.points.length - 1] : st.points[0];
    const b = isRev ? st.points[0] : st.points[st.points.length - 1];
    const mid: GeoPoint = {
      latitude: (a[0] + b[0]) / 2,
      longitude: (a[1] + b[1]) / 2,
    };
    const d = haversineDistanceKm(origin, mid);
    if (d > 0.35) continue;

    const dx = (b[1] - a[1]) * cosLat;
    const dy = b[0] - a[0];
    const len = Math.hypot(dx, dy);
    if (len < 1e-8) continue;

    const dot = (dx / len) * ux + (dy / len) * uy;
    // Si es doble sentido, puede ir en ambos sentidos; si es oneway, solo si va a favor (dot > 0)
    const legalAlignment = st.oneway === 'no' ? Math.abs(dot) : dot;
    if (st.oneway !== 'no' && dot < 0.1) continue;

    const score = legalAlignment * 10 - d * 15 + (st.name ? 2 : 0);
    if (score > bestScore) {
      bestScore = score;
      bestName = st.name || (isEn ? 'the drivable road' : 'la vía transitable');
    }
  }

  if (!bestName) return null;
  return isEn
    ? `Follow the legal direction along ${bestName}`
    : `Toma el sentido habilitado por ${bestName}`;
}

export function formatSpokenDistance(km: number, isEn: boolean): string {
  if (!Number.isFinite(km) || km < 0) return '';
  const meters = Math.round(km * 1000);
  if (meters < 1000) {
    const rounded = Math.max(20, Math.round(meters / 10) * 10);
    return isEn ? `${rounded} meters` : `${rounded} metros`;
  }
  const fixed = km < 10 ? km.toFixed(1) : String(Math.round(km));
  return isEn ? `${fixed} kilometers` : `${fixed} kilómetros`;
}

export function cardinalToSpokenWord(cardinal: string, isEn: boolean): string {
  const mapEs: Record<string, string> = {
    N: 'el norte',
    NE: 'el noreste',
    E: 'el este',
    SE: 'el sureste',
    S: 'el sur',
    SO: 'el suroeste',
    O: 'el oeste',
    NO: 'el noroeste',
  };
  const mapEn: Record<string, string> = {
    N: 'north',
    NE: 'northeast',
    E: 'east',
    SE: 'southeast',
    S: 'south',
    SW: 'southwest',
    W: 'west',
    NW: 'northwest',
  };
  return isEn
    ? mapEn[cardinal] || cardinal
    : mapEs[cardinal] || cardinal;
}

export function buildSpokenStartAnnouncement(params: {
  destinationName: string;
  distKm: number;
  etaMins: number;
  cardinal: string;
  firstInstruction?: string;
  hasRoadRoute: boolean;
  isEn: boolean;
}): string {
  const distWord = formatSpokenDistance(params.distKm, params.isEn);
  const etaWord = formatDurationLong(params.etaMins, params.isEn);

  if (params.isEn) {
    const lead = `Starting car route to ${params.destinationName}. Distance ${distWord}, estimated driving time ${etaWord} based on the real road.`;
    if (params.hasRoadRoute && params.firstInstruction) {
      return `${lead} ${params.firstInstruction}.`;
    }
    return `${lead} Head ${cardinalToSpokenWord(params.cardinal, true)}.`;
  }

  const lead = `Iniciando ruta en carro hacia ${params.destinationName}. Distancia ${distWord}, tiempo estimado en carro ${etaWord} según la ruta real.`;
  if (params.hasRoadRoute && params.firstInstruction) {
    return `${lead} ${params.firstInstruction}.`;
  }
  return `${lead} Dirígete hacia ${cardinalToSpokenWord(params.cardinal, false)}.`;
}

export function buildSpokenStepAnnouncement(params: {
  stepDistKm: number;
  instruction: string;
  isEn: boolean;
}): string {
  const meters = Math.round(params.stepDistKm * 1000);
  if (meters <= 45) {
    return `${params.instruction}.`;
  }
  const distWord = formatSpokenDistance(params.stepDistKm, params.isEn);
  return params.isEn
    ? `In ${distWord}, ${params.instruction.charAt(0).toLowerCase()}${params.instruction.slice(1)}.`
    : `En ${distWord}, ${params.instruction.charAt(0).toLowerCase()}${params.instruction.slice(1)}.`;
}

export async function fetchElevationMeters(
  latitude: number,
  longitude: number
): Promise<number | null> {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;

  // 1) Open-Meteo Elevation API (rápida, gratuita y sin API Key)
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(
      `https://api.open-meteo.com/v1/elevation?latitude=${latitude.toFixed(5)}&longitude=${longitude.toFixed(5)}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as { elevation?: number[] };
      const elev = data?.elevation?.[0];
      if (typeof elev === 'number' && Number.isFinite(elev)) {
        return Math.round(elev);
      }
    }
  } catch {
    // Intenta fallback
  }

  // 2) Fallback: Open-Elevation
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(
      `https://api.open-elevation.com/api/v1/lookup?locations=${latitude.toFixed(5)},${longitude.toFixed(5)}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as {
        results?: Array<{ elevation?: number }>;
      };
      const elev = data?.results?.[0]?.elevation;
      if (typeof elev === 'number' && Number.isFinite(elev)) {
        return Math.round(elev);
      }
    }
  } catch {
    // Ignorar error de red
  }

  return null;
}
