export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export interface GeocodedPlaceResult extends GeoPoint {
  shortLoc?: string;
  fullLoc?: string;
}

interface GoogleGeocodeResponse {
  found: boolean;
  lat?: number;
  lng?: number;
  placeLabel?: string;
}

const CELENDIN_CENTER: GeoPoint = {
  latitude: -6.86543,
  longitude: -78.14547,
};

const OLC_ALPHABET = '23456789CFGHJMPQRVWX';

export function isGoogleMapsLink(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  return /^https?:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps|maps\.google\.com|www\.google\.com\/maps|google\.com\/maps)/i.test(
    url.trim()
  );
}

function deg2rad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function haversineDistanceKm(a: GeoPoint, b: GeoPoint): number {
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

function encodePlusCodePrefix(lat: number, lng: number): string {
  const clampLat = Math.max(-90, Math.min(89.999999, lat)) + 90;
  const clampLng = ((lng + 180) % 360 + 360) % 360;
  const latDeg = Math.floor(clampLat);
  const lngDeg = Math.floor(clampLng);
  return (
    OLC_ALPHABET[Math.floor(latDeg / 20)] +
    OLC_ALPHABET[Math.floor(lngDeg / 20)] +
    OLC_ALPHABET[latDeg % 20] +
    OLC_ALPHABET[lngDeg % 20]
  );
}

function decodePlusCodeToCoords(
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

  return decodePlusCodeToCoords(text, CELENDIN_CENTER);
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

export async function fetchElevationMeters(
  latitude: number,
  longitude: number
): Promise<number | null> {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;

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
    // Fallback
  }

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
    // Ignore
  }

  return null;
}

async function fetchDrivingRouteSummary(
  origin: GeoPoint,
  destination: GeoPoint
): Promise<{ distanceMeters: number; durationSeconds: number } | null> {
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
    directions_options: { units: 'kilometers', language: 'es-ES' },
  };

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6500);
    const res = await fetch(
      `https://valhalla1.openstreetmap.de/route?json=${encodeURIComponent(
        JSON.stringify(payload)
      )}`,
      {
        signal: controller.signal,
        headers: { 'User-Agent': 'AppTurismoCelendin/1.0' },
      }
    );
    clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as {
        trip?: { summary?: { length?: number; time?: number } };
      };
      const lenKm = Number(data?.trip?.summary?.length);
      const timeSec = Number(data?.trip?.summary?.time);
      if (Number.isFinite(lenKm) && lenKm > 0 && Number.isFinite(timeSec)) {
        return { distanceMeters: lenKm * 1000, durationSeconds: timeSec };
      }
    }
  } catch {
    // Fallback OSRM
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const osrmUrl =
      `https://router.project-osrm.org/route/v1/driving/` +
      `${origin.longitude.toFixed(5)},${origin.latitude.toFixed(5)};` +
      `${destination.longitude.toFixed(5)},${destination.latitude.toFixed(5)}` +
      `?overview=false`;
    const res = await fetch(osrmUrl, { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as {
        routes?: Array<{ distance?: number; duration?: number }>;
      };
      const first = data?.routes?.[0];
      if (first && Number(first.distance) > 0 && Number(first.duration) > 0) {
        return {
          distanceMeters: Number(first.distance),
          durationSeconds: Number(first.duration) * 1.25,
        };
      }
    }
  } catch {
    // Fallback haversine
  }

  return null;
}

export async function estimatePlaceMetricsFromCelendin(
  destination: GeoPoint
): Promise<{
  distanciaCorta: string;
  tiempoEstimado: string;
  altitudTexto?: string;
}> {
  const [roadSummary, elevationMeters] = await Promise.all([
    fetchDrivingRouteSummary(CELENDIN_CENTER, destination),
    fetchElevationMeters(destination.latitude, destination.longitude),
  ]);

  const rawLineKm = haversineDistanceKm(CELENDIN_CENTER, destination);
  const hasRoad = Boolean(roadSummary && roadSummary.distanceMeters > 50);
  const routeDistKm = hasRoad
    ? roadSummary!.distanceMeters / 1000
    : rawLineKm * 1.45;

  const distanciaCorta =
    routeDistKm < 0.4
      ? 'Centro'
      : routeDistKm < 1
      ? `${Math.round(routeDistKm * 1000)} m`
      : `${routeDistKm.toFixed(1)} km`;

  const mins = hasRoad
    ? Math.max(1, Math.round(roadSummary!.durationSeconds / 60))
    : Math.max(1, Math.round((routeDistKm / 30) * 60));

  const compactTime =
    mins < 60
      ? `${mins} min`
      : mins % 60 > 0
      ? `${Math.floor(mins / 60)} h ${mins % 60} min`
      : `${Math.floor(mins / 60)} h`;

  const tiempoEstimado = `${compactTime} en auto`;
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
