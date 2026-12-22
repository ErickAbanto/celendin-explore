import { z } from 'zod';
import type {
  CreatePlaceReviewDTO,
  PlaceReview,
  PlaceTip,
} from '@shared/types';
import { cleanText } from '../utils/helpers';

export const placeTipSchema = z
  .object({
    llevar: z.string().optional(),
    mejorHorario: z.string().optional(),
    dificultad: z.string().optional(),
  })
  .passthrough();

export const placeInputSchema = z
  .object({
    id: z.string().optional(),
    nombre: z.string().optional(),
    ubicacion: z.string().optional(),
    direccionCorta: z.string().optional(),
    distancia: z.string().optional(),
    distanciaCorta: z.string().optional(),
    distanciaGrid: z.string().optional(),
    altitudTexto: z.string().optional(),
    categoria: z.string().optional(),
    categoriaFiltro: z.string().optional(),
    precioTexto: z.string().optional(),
    etiquetaDestacado: z.string().optional(),
    horario: z.string().optional(),
    tiempoEstimado: z.string().optional(),
    tips: placeTipSchema.optional(),
    desc: z.string().optional(),
    historia: z.string().optional(),
    actividades: z.string().optional(),
    imagen: z.string().optional(),
    mapEmbedUrl: z.string().optional(),
    lat: z.union([z.number(), z.string()]).optional(),
    lng: z.union([z.number(), z.string()]).optional(),
    mapsQuery: z.string().optional(),
    esExperienciaHoy: z.union([z.boolean(), z.string()]).optional(),
  })
  .passthrough();

const placeReviewSchema = z
  .object({
    rating: z.coerce.number().min(1).max(5).optional(),
    comentario: z.string().optional(),
    autor: z.string().optional(),
    deviceId: z.string().optional(),
  })
  .passthrough();

export interface FormattedReviewResult {
  rating: number;
  deviceId: string;
  reviewEntry: PlaceReview | null;
}

export interface PlaceUpdateFields {
  nombre?: string;
  mapsLabel?: string;
  ubicacion?: string;
  direccionCorta?: string;
  categoria?: string;
  categoriaFiltro?: string;
  distanciaCorta?: string;
  distanciaGrid?: string;
  distancia?: string;
  altitudTexto?: string;
  precioTexto?: string;
  horario?: string;
  tiempoEstimado?: string;
  desc?: string;
  imagen?: string;
  mapEmbedUrl?: string;
  lat?: number;
  lng?: number;
  mapsQuery?: string;
  esExperienciaHoy?: boolean;
  tips?: PlaceTip;
}

export function formatReviewInput(
  rawBody: Partial<CreatePlaceReviewDTO> = {}
): FormattedReviewResult {
  const parsed = placeReviewSchema.safeParse(rawBody);
  const body = parsed.success ? parsed.data : {};
  const rating = Math.min(5, Math.max(1, Math.round(Number(body.rating) || 5)));
  const deviceId = cleanText(body.deviceId || '', 64);
  const autor = cleanText(body.autor || 'Viajero Explorador', 35);
  const comentario = cleanText(body.comentario || '', 180);
  return {
    rating,
    deviceId,
    reviewEntry: comentario
      ? {
          autor: autor || 'Viajero Explorador',
          fecha: 'Reciente',
          rating,
          comentario,
        }
      : null,
  };
}
