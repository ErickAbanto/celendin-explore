import { z } from 'zod';
import type {
  CreateDirectoryItemDTO,
  DirectoryItemDTO,
  UpdateDirectoryItemDTO,
} from '@shared/types';
import { LIMITS } from '../constants/limits';
import { MESSAGES } from '../constants/messages';
import { cleanText, normalizePhonePair, slugifyId } from '../utils/helpers';

const directoryInputSchema = z
  .object({
    id: z.string().optional(),
    nombre: z.string().optional(),
    categoria: z.string().optional(),
    badge: z.string().optional(),
    rangoPrecio: z.string().optional(),
    especialidad: z.string().optional(),
    direccion: z.string().optional(),
    telefono: z.string().optional(),
    whatsapp: z.string().optional(),
    imagen: z.string().optional(),
    esDestacado: z.union([z.boolean(), z.string()]).optional(),
    etiquetaPromo: z.string().optional(),
  })
  .passthrough();

export const directoryRatingSchema = z
  .object({
    rating: z.coerce.number().min(1).max(5).default(5),
  })
  .passthrough();

export function validateAndSanitizeDirectoryCreate(
  rawBody: Partial<CreateDirectoryItemDTO> = {},
  count = 0
): { error?: string; data?: DirectoryItemDTO } {
  const parsed = directoryInputSchema.safeParse(rawBody);
  if (!parsed.success) {
    return { error: MESSAGES.DIRECTORY_REQUIRED };
  }
  const body = parsed.data;
  const nombre = cleanText(body.nombre, 80);
  const categoria = cleanText(body.categoria || 'Gastronomía', 35);
  const especialidad = cleanText(body.especialidad, 140);
  const direccion = cleanText(body.direccion, 120);

  if (!nombre || !especialidad || !direccion) {
    return { error: MESSAGES.DIRECTORY_REQUIRED };
  }

  const badge =
    cleanText(body.badge || categoria || 'Recomendado', 35) || 'Recomendado';
  const rangoPrecio =
    cleanText(body.rangoPrecio || 'S/ 15 - S/ 45', 35) || 'S/ 15 - S/ 45';
  const { telefono, whatsapp } = normalizePhonePair(
    body.telefono,
    body.whatsapp,
    '51976000000'
  );
  const imagen = cleanText(body.imagen, LIMITS.MAX_IMAGE_URL_LENGTH);

  return {
    data: {
      id: cleanText(body.id, 60) || slugifyId('dir', nombre),
      categoria,
      badge,
      rangoPrecio,
      nombre,
      verificado: true,
      rating: '0.0',
      ratingSum: 0,
      resenasCount: 0,
      especialidad,
      direccion,
      telefono,
      whatsapp,
      imagen,
      orden: count + 1,
      esDestacado:
        body.esDestacado === true || body.esDestacado === 'true',
      etiquetaPromo: cleanText(body.etiquetaPromo || '', 30),
    },
  };
}

export interface DirectoryUpdateFields {
  nombre?: string;
  categoria?: string;
  badge?: string;
  especialidad?: string;
  direccion?: string;
  rangoPrecio?: string;
  telefono?: string;
  whatsapp?: string;
  imagen?: string;
  esDestacado?: boolean;
  etiquetaPromo?: string;
}

export function sanitizeDirectoryUpdate(
  rawBody: UpdateDirectoryItemDTO = {}
): DirectoryUpdateFields {
  const parsed = directoryInputSchema.safeParse(rawBody);
  const body = parsed.success ? parsed.data : {};
  const updates: DirectoryUpdateFields = {};

  if (typeof body.nombre === 'string' && body.nombre.trim()) {
    updates.nombre = body.nombre.trim().slice(0, 80);
  }
  if (typeof body.categoria === 'string' && body.categoria.trim()) {
    updates.categoria = body.categoria.trim().slice(0, 35);
    updates.badge = cleanText(body.badge || updates.categoria, 35);
  }
  if (typeof body.especialidad === 'string' && body.especialidad.trim()) {
    updates.especialidad = body.especialidad.trim().slice(0, 140);
  }
  if (typeof body.direccion === 'string' && body.direccion.trim()) {
    updates.direccion = body.direccion.trim().slice(0, 120);
  }
  if (typeof body.rangoPrecio === 'string') {
    updates.rangoPrecio =
      body.rangoPrecio.trim().slice(0, 35) || 'S/ 15 - S/ 45';
  }
  if (typeof body.telefono === 'string' && body.telefono.trim()) {
    const { telefono, whatsapp } = normalizePhonePair(
      body.telefono,
      body.whatsapp,
      '51976579996'
    );
    updates.telefono = telefono;
    updates.whatsapp = whatsapp;
  }
  if (typeof body.imagen === 'string') {
    updates.imagen = body.imagen.trim().slice(0, LIMITS.MAX_IMAGE_URL_LENGTH);
  }
  if (body.esDestacado !== undefined) {
    updates.esDestacado =
      body.esDestacado === true || body.esDestacado === 'true';
  }
  if (typeof body.etiquetaPromo === 'string') {
    updates.etiquetaPromo = cleanText(body.etiquetaPromo, 30);
  }
  return updates;
}
