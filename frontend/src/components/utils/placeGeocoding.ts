import {
  CELENDIN_CENTER,
  decodePlusCodeToCoords,
  extractCoordsFromMapInput,
  haversineDistanceKm,
  isGoogleMapsLink,
  type GeoPoint,
} from './geoCoords';
import {
  estimatePlaceMetricsFromCelendin,
  fetchElevationMeters,
} from './placeMetrics';

export {
  CELENDIN_CENTER,
  decodePlusCodeToCoords,
  estimatePlaceMetricsFromCelendin,
  extractCoordsFromMapInput,
  fetchElevationMeters,
  haversineDistanceKm,
  isGoogleMapsLink,
  type GeoPoint,
};

export interface GeocodedPlaceResult extends GeoPoint {
  shortLoc?: string;
  fullLoc?: string;
}

export interface GoogleGeocodeResponse {
  found: boolean;
  lat?: number;
  lng?: number;
  placeLabel?: string;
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
  const townPart =
    address?.town || address?.city || address?.county || 'Celendín';
  const shortLoc =
    [shortPart, townPart].filter(Boolean).join(', ') || 'Celendín';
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
  return words.filter((w) => w.length >= 3 && !GEO_GENERIC_WORDS.has(w));
}

function candidateMatchesPlaceTokens(
  candidateText: string,
  tokens: string[]
): boolean {
  if (tokens.length === 0) return true;
  const norm = normalizeGeoText(candidateText);
  return tokens.some((tok) => norm.includes(tok));
}

function buildLabelsFromGooglePlaceLabel(
  rawLabel: string,
  fallbackRev?: { shortLoc: string; fullLoc: string } | null
): { shortLoc: string; fullLoc: string } {
  const withoutPlus = rawLabel
    .replace(
      /^[23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,4}\s*/i,
      ''
    )
    .trim();
  const parts = withoutPlus
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    const locTail = parts
      .slice(1)
      .join(', ')
      .replace(/\b\d{5}\b/g, '')
      .trim();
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
        'User-Agent':
          'AppTurismoCelendin/1.0 (+https://celendin-explore.onrender.com)',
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

  const nominatimHeaders = {
    'User-Agent':
      'AppTurismoCelendin/1.0 (+https://celendin-explore.onrender.com)',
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
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
          searchQuery
        )}` + `&format=json&addressdetails=1&limit=5&countrycodes=pe${boxParam}`;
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
          haversineDistanceKm(CELENDIN_CENTER, {
            latitude: lat,
            longitude: lng,
          }) <= 60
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

  const exact = await tryNominatim(q, false);
  if (exact) return exact;

  const cleanName = q.replace(/,?\s*celend[ií]n.*$/i, '').trim() || q;
  const bounded = await tryNominatim(cleanName, true);
  if (bounded) return bounded;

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
          haversineDistanceKm(CELENDIN_CENTER, {
            latitude: lat,
            longitude: lng,
          }) <= 60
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
