import type {
  CultureItemDTO,
  GalleryImageDTO,
  HealthStatusDTO,
} from '@shared/types';
import * as contentRepo from '../repositories/content.repository';
import { MESSAGES } from '../constants/messages';
import { toPlainObject } from '../utils/helpers';

export function getHealthStatus(): HealthStatusDTO {
  return {
    ok: true,
    app: MESSAGES.APP_NAME,
    db: MESSAGES.DB_PROVIDER,
  };
}

export async function listCulture(): Promise<CultureItemDTO[]> {
  const list = await contentRepo.findAllCulture();
  return list
    .map((doc) => toPlainObject<CultureItemDTO>(doc))
    .filter((item): item is CultureItemDTO => item !== null);
}

export async function listGalleryImages(): Promise<GalleryImageDTO[]> {
  const list = await contentRepo.findAllGalleryImages();
  return list
    .map((doc) => toPlainObject<GalleryImageDTO>(doc))
    .filter((item): item is GalleryImageDTO => item !== null);
}
