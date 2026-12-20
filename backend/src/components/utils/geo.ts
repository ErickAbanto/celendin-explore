const OLC_ALPHABET = '23456789CFGHJMPQRVWX';

export function sanitizeCoord(
  value: unknown,
  min: number,
  max: number
): number | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const num = Number(value);
  if (!Number.isFinite(num) || num < min || num > max) return undefined;
  return Number(num.toFixed(6));
}

export function decodeCelendinPlusCode(raw: string): {
  lat?: number;
  lng?: number;
} {
  const match = raw
    .toUpperCase()
    .match(/\b([23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,4})\b/);
  if (!match) return {};
  let code = match[1];
  const plusIdx = code.indexOf('+');
  const recovered = plusIdx < 8;
  if (recovered) {
    code = '6753'.slice(0, 8 - plusIdx) + code;
  }
  const clean = code.replace('+', '');
  if (clean.length < 10) return {};

  let lat = -90;
  let lng = -180;
  let res = 20;
  for (let i = 0; i < 10; i += 2) {
    const vLat = OLC_ALPHABET.indexOf(clean[i]);
    const vLng = OLC_ALPHABET.indexOf(clean[i + 1]);
    if (vLat < 0 || vLng < 0) return {};
    lat += vLat * res;
    lng += vLng * res;
    res /= 20;
  }
  lat += res * 10;
  lng += res * 10;

  if (recovered) {
    if (lat - -6.86543 > 0.5) lat -= 1;
    else if (-6.86543 - lat > 0.5) lat += 1;
    if (lng - -78.14547 > 0.5) lng -= 1;
    else if (-78.14547 - lng > 0.5) lng += 1;
  }

  return {
    lat: sanitizeCoord(lat, -90, 90),
    lng: sanitizeCoord(lng, -180, 180),
  };
}

export function extractCoordsFromText(raw?: string): {
  lat?: number;
  lng?: number;
} {
  if (!raw || typeof raw !== 'string') return {};
  const text = raw.replace(/%2C/gi, ',');

  const pb2d3d = text.match(/!2d(-?\d+\.\d+)!3d(-?\d+\.\d+)/);
  if (pb2d3d) {
    return {
      lat: sanitizeCoord(pb2d3d[2], -90, 90),
      lng: sanitizeCoord(pb2d3d[1], -180, 180),
    };
  }
  const pb3d4d = text.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (pb3d4d) {
    return {
      lat: sanitizeCoord(pb3d4d[1], -90, 90),
      lng: sanitizeCoord(pb3d4d[2], -180, 180),
    };
  }
  const atPair = text.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (atPair) {
    return {
      lat: sanitizeCoord(atPair[1], -90, 90),
      lng: sanitizeCoord(atPair[2], -180, 180),
    };
  }
  const pair = text.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
  if (pair) {
    return {
      lat: sanitizeCoord(pair[1], -90, 90),
      lng: sanitizeCoord(pair[2], -180, 180),
    };
  }
  return decodeCelendinPlusCode(text);
}
