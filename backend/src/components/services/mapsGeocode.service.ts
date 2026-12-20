import { HttpError } from '../utils/httpError';
import { extractCoordsFromText } from '../utils/geo';

const ALLOWED_MAP_HOSTS = new Set([
  'maps.app.goo.gl',
  'goo.gl',
  'maps.google.com',
  'www.google.com',
  'google.com',
]);

export async function geocodePlaceInGoogleMaps(rawQuery: string): Promise<{
  found: boolean;
  lat?: number;
  lng?: number;
  placeLabel?: string;
}> {
  const q = String(rawQuery || '').trim();
  if (!q) return { found: false };

  const searchQuery = /celend[ií]n|cajamarca|per[uú]/i.test(q)
    ? q
    : `${q}, Celendín, Cajamarca, Perú`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const url = `https://maps.google.com/maps?q=${encodeURIComponent(
      searchQuery
    )}&hl=es&z=15&output=embed`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0',
        'Accept-Language': 'es-PE,es;q=0.9',
      },
    });
    if (!res.ok) return { found: false };
    const html = await res.text();

    const pinBlock = html.match(
      /\[\[\[([0-9.]+),(-?\d+\.\d+),(-?\d+\.\d+)\],\[0,0,0\][^\]]*\],15,null,\[\["0x[0-9a-f]+:0x[0-9a-f]+","([^"]+)"/i
    );
    if (pinBlock) {
      const scale = Number(pinBlock[1]);
      const lng = Number(pinBlock[2]);
      const lat = Number(pinBlock[3]);
      const rawLabel = pinBlock[4] || '';
      if (
        Number.isFinite(lat) &&
        Number.isFinite(lng) &&
        Math.abs(lat) <= 90 &&
        Math.abs(lng) <= 180 &&
        scale < 30000
      ) {
        const cleanLabel = rawLabel.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) =>
          String.fromCharCode(parseInt(h, 16))
        );
        return {
          found: true,
          lat: Number(lat.toFixed(6)),
          lng: Number(lng.toFixed(6)),
          placeLabel: cleanLabel,
        };
      }
    }

    return { found: false };
  } catch {
    return { found: false };
  } finally {
    clearTimeout(timer);
  }
}

export async function resolveMapLink(rawUrl: string): Promise<{
  resolvedUrl: string;
  lat?: number;
  lng?: number;
  placeName?: string;
}> {
  const input = String(rawUrl || '').trim();
  if (!input) {
    throw new HttpError(400, 'Enlace de mapa vacío.');
  }

  const directCoords = extractCoordsFromText(input);
  let resolvedUrl = input;

  let parsedUrl: URL | null = null;
  try {
    parsedUrl = new URL(input);
  } catch {
    parsedUrl = null;
  }

  if (
    parsedUrl &&
    (parsedUrl.protocol === 'https:' || parsedUrl.protocol === 'http:') &&
    ALLOWED_MAP_HOSTS.has(parsedUrl.hostname.toLowerCase()) &&
    (directCoords.lat === undefined || directCoords.lng === undefined)
  ) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const response = await fetch(parsedUrl.toString(), {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
        headers: { 'User-Agent': 'AppTurismoCelendin/1.0' },
      });
      if (response.url) {
        resolvedUrl = response.url;
      }
      const afterRedirect = extractCoordsFromText(resolvedUrl);
      if (afterRedirect.lat === undefined || afterRedirect.lng === undefined) {
        const html = await response.text().catch(() => '');
        const metaCoords = extractCoordsFromText(html);
        if (metaCoords.lat !== undefined && metaCoords.lng !== undefined) {
          return {
            resolvedUrl,
            lat: metaCoords.lat,
            lng: metaCoords.lng,
          };
        }
      }
    } catch {
      // Mantiene resolvedUrl original si falla el redirect
    } finally {
      clearTimeout(timer);
    }
  }

  const finalCoords = extractCoordsFromText(resolvedUrl);
  const placeMatch = resolvedUrl.match(/\/maps\/place\/([^/?#]+)/i);
  const placeName = placeMatch
    ? decodeURIComponent(placeMatch[1].replace(/\+/g, ' ')).trim()
    : undefined;

  return {
    resolvedUrl,
    ...(finalCoords.lat !== undefined && finalCoords.lng !== undefined
      ? { lat: finalCoords.lat, lng: finalCoords.lng }
      : {}),
    ...(placeName ? { placeName } : {}),
  };
}
