export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export const CELENDIN_CENTER: GeoPoint = {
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

function encodePlusCodePrefix(lat: number, lng: number): string {
  const clampLat = Math.max(-90, Math.min(89.999999, lat)) + 90;
  const clampLng = (((lng + 180) % 360) + 360) % 360;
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
