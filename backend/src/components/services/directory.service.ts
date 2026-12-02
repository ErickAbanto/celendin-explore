import type {
  CreateDirectoryItemDTO,
  DeleteResultDTO,
  DirectoryItemDTO,
  RateDirectoryItemDTO,
  UpdateDirectoryItemDTO,
} from '@shared/types';
import * as directoryRepo from '../repositories/directory.repository';
import { LIMITS } from '../constants/limits';
import { MESSAGES } from '../constants/messages';
import { HttpError } from '../utils/httpError';
import { computeAverageRating, toPlainObject } from '../utils/helpers';
import {
  sanitizeDirectoryUpdate,
  validateAndSanitizeDirectoryCreate,
} from '../validators/directory.validator';

export async function listDirectory(): Promise<DirectoryItemDTO[]> {
  const list = await directoryRepo.findAllDirectoryItems();
  return list
    .map((doc) => toPlainObject<DirectoryItemDTO>(doc))
    .filter((item): item is DirectoryItemDTO => item !== null);
}

export async function createDirectoryItem(
  body: Partial<CreateDirectoryItemDTO>
): Promise<DirectoryItemDTO> {
  const count = await directoryRepo.countDirectoryItems();
  if (count >= LIMITS.MAX_DIRECTORY_FREE_TIER) {
    throw new HttpError(
      409,
      `Límite máximo de ${LIMITS.MAX_DIRECTORY_FREE_TIER} establecimientos alcanzado.`
    );
  }

  const { error, data } = validateAndSanitizeDirectoryCreate(body, count);
  if (error || !data) {
    throw new HttpError(400, error || MESSAGES.DIRECTORY_REQUIRED);
  }

  const created = await directoryRepo.createDirectoryItem(data);
  const plain = toPlainObject<DirectoryItemDTO>(created);
  if (!plain) {
    throw new HttpError(500, 'No se pudo serializar el establecimiento.');
  }
  return plain;
}

export async function updateDirectoryItem(
  itemId: string,
  body: UpdateDirectoryItemDTO
): Promise<DirectoryItemDTO> {
  const updates = sanitizeDirectoryUpdate(body);
  const updated = await directoryRepo.updateDirectoryItemById(itemId, updates);
  const plain = toPlainObject<DirectoryItemDTO>(updated);
  if (!plain) {
    throw new HttpError(404, MESSAGES.DIRECTORY_NOT_FOUND);
  }
  return plain;
}

export async function removeDirectoryItem(
  itemId: string
): Promise<DeleteResultDTO> {
  await directoryRepo.deleteDirectoryItemById(itemId);
  return { ok: true, id: itemId };
}

export async function addDirectoryRating(
  itemId: string,
  body: Partial<RateDirectoryItemDTO>
): Promise<DirectoryItemDTO> {
  const rating = Math.min(
    5,
    Math.max(1, Math.round(Number(body?.rating) || 5))
  );
  const updated = await directoryRepo.pushDirectoryRating(
    itemId,
    LIMITS.MAX_REVIEWS_PER_ITEM,
    rating
  );
  if (!updated) {
    const exists = await directoryRepo.existsDirectoryItemById(itemId);
    if (!exists) {
      throw new HttpError(404, MESSAGES.DIRECTORY_NOT_FOUND_SHORT);
    }
    throw new HttpError(
      409,
      `Límite máximo de ${LIMITS.MAX_REVIEWS_PER_ITEM} calificaciones alcanzado.`,
      { limitReached: true }
    );
  }

  updated.rating = computeAverageRating(
    updated.ratingSum,
    updated.resenasCount
  );
  await updated.save();

  const plain = toPlainObject<DirectoryItemDTO>(updated);
  if (!plain) {
    throw new HttpError(500, 'No se pudo serializar la calificación.');
  }
  return plain;
}
