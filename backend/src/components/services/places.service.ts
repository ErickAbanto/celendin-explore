import type { UpdateQuery } from 'mongoose';
import type {
  CreatePlaceDTO,
  CreatePlaceReviewDTO,
  DeleteResultDTO,
  PlaceDTO,
  UpdatePlaceDTO,
} from '@shared/types';
import * as placesRepo from '../repositories/places.repository';
import type { PlaceDocument } from '../models/Place';
import { LIMITS } from '../constants/limits';
import { MESSAGES } from '../constants/messages';
import { HttpError } from '../utils/httpError';
import { computeAverageRating, toPlainObject } from '../utils/helpers';
import {
  extractCoordsFromText,
  formatReviewInput,
  sanitizePlaceUpdate,
  validateAndSanitizePlaceCreate,
} from '../validators/places.validator';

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

    // Google Maps embed incluye el bloque [[[scale,lng,lat],[0,0,0],...],15,null,[["0x...:0x...","Nombre / Plus Code"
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

  const allowedHosts = new Set([
    'maps.app.goo.gl',
    'goo.gl',
    'maps.google.com',
    'www.google.com',
    'google.com',
  ]);

  if (
    parsedUrl &&
    (parsedUrl.protocol === 'https:' || parsedUrl.protocol === 'http:') &&
    allowedHosts.has(parsedUrl.hostname.toLowerCase()) &&
    (directCoords.lat === undefined || directCoords.lng === undefined)
  ) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const response = await fetch(parsedUrl.toString(), {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          'User-Agent': 'AppTurismoCelendin/1.0',
        },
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

export async function listPlaces(): Promise<PlaceDTO[]> {
  const list = await placesRepo.findAllPlaces();
  return list
    .map((doc) => toPlainObject<PlaceDTO>(doc))
    .filter((item): item is PlaceDTO => item !== null);
}

export async function createPlace(
  body: Partial<CreatePlaceDTO>
): Promise<PlaceDTO> {
  const count = await placesRepo.countPlaces();
  if (count >= LIMITS.MAX_PLACES_FREE_TIER) {
    throw new HttpError(
      409,
      `Límite máximo de ${LIMITS.MAX_PLACES_FREE_TIER} lugares alcanzado.`
    );
  }

  const { error, data } = validateAndSanitizePlaceCreate(body, count);
  if (error || !data) {
    throw new HttpError(400, error || MESSAGES.PLACE_REQUIRED);
  }

  const created = await placesRepo.createPlace(data);
  const plain = toPlainObject<PlaceDTO>(created);
  if (!plain) {
    throw new HttpError(500, 'No se pudo serializar el lugar creado.');
  }
  return plain;
}

export async function updatePlace(
  placeId: string,
  body: UpdatePlaceDTO
): Promise<PlaceDTO> {
  const updates = sanitizePlaceUpdate(body);
  const updated = await placesRepo.updatePlaceById(placeId, updates);
  const plain = toPlainObject<PlaceDTO>(updated);
  if (!plain) {
    throw new HttpError(404, MESSAGES.PLACE_NOT_FOUND);
  }
  return plain;
}

export async function removePlace(placeId: string): Promise<DeleteResultDTO> {
  await placesRepo.deletePlaceById(placeId);
  return { ok: true, id: placeId };
}

export async function addPlaceReview(
  placeId: string,
  body: Partial<CreatePlaceReviewDTO>
): Promise<PlaceDTO> {
  const { rating, deviceId, reviewEntry } = formatReviewInput(body);

  // Calificación única por dispositivo/lugar (actualiza el voto existente sin duplicarlo)
  if (deviceId) {
    const place = await placesRepo.findPlaceById(placeId);
    if (!place) {
      throw new HttpError(404, MESSAGES.PLACE_NOT_FOUND_SHORT);
    }

    const list = Array.isArray(place.ratingsByDevice)
      ? place.ratingsByDevice
      : [];
    const existing = list.find((entry) => entry.deviceId === deviceId);

    if (existing) {
      const prevRating = Number(existing.rating) || 0;
      existing.rating = rating;
      place.ratingSum = Math.max(0, (place.ratingSum || 0) - prevRating + rating);
    } else {
      list.push({ deviceId, rating });
      place.ratingsByDevice = list;
      place.resenasCount = (place.resenasCount || 0) + 1;
      place.ratingSum = (place.ratingSum || 0) + rating;
    }

    place.rating = computeAverageRating(place.ratingSum, place.resenasCount);
    await place.save();

    const plain = toPlainObject<PlaceDTO>(place);
    if (!plain) {
      throw new HttpError(500, 'No se pudo serializar la calificación.');
    }
    return plain;
  }

  const updateOps: UpdateQuery<PlaceDocument> = {
    $inc: { resenasCount: 1, ratingSum: rating },
  };
  if (reviewEntry) {
    updateOps.$push = {
      resenas: {
        $each: [reviewEntry],
        $position: 0,
        $slice: LIMITS.MAX_REVIEWS_PER_ITEM,
      },
    };
  }

  const updated = await placesRepo.pushPlaceReview(
    placeId,
    LIMITS.MAX_REVIEWS_PER_ITEM,
    updateOps
  );
  if (!updated) {
    const exists = await placesRepo.existsPlaceById(placeId);
    if (!exists) {
      throw new HttpError(404, MESSAGES.PLACE_NOT_FOUND_SHORT);
    }
    throw new HttpError(
      409,
      `Límite máximo de ${LIMITS.MAX_REVIEWS_PER_ITEM} reseñas alcanzado para este destino.`,
      { limitReached: true }
    );
  }

  updated.rating = computeAverageRating(
    updated.ratingSum,
    updated.resenasCount
  );
  await updated.save();

  const plain = toPlainObject<PlaceDTO>(updated);
  if (!plain) {
    throw new HttpError(500, 'No se pudo serializar la reseña.');
  }
  return plain;
}
