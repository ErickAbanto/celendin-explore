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
  formatReviewInput,
  sanitizePlaceUpdate,
  validateAndSanitizePlaceCreate,
} from '../validators/places.validator';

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
  const { rating, reviewEntry } = formatReviewInput(body);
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
