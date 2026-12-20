import { z } from 'zod';
import type {
  CreatePlaceDTO,
  CreatePlaceReviewDTO,
  PlaceDTO,
  PlaceReview,
  PlaceTip,
  UpdatePlaceDTO,
} from '@shared/types';
import { LIMITS } from '../constants/limits';
import { MESSAGES } from '../constants/messages';
import { extractCoordsFromText, sanitizeCoord } from '../utils/geo';
import { cleanText, slugifyId } from '../utils/helpers';

const placeTipSchema = z
  .object({
    llevar: z.string().optional(),
    mejorHorario: z.string().optional(),
    dificultad: z.string().optional(),
  })
  .passthrough();

const placeInputSchema = z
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

export function validateAndSanitizePlaceCreate(
  rawBody: Partial<CreatePlaceDTO> = {},
  count = 0
): { error?: string; data?: PlaceDTO } {
  const parsed = placeInputSchema.safeParse(rawBody);
  if (!parsed.success) {
    return { error: MESSAGES.PLACE_REQUIRED };
  }
  const body = parsed.data;
  const nombre = cleanText(body.nombre, 80);
  const ubicacion = cleanText(body.ubicacion, 120);
  const categoria = cleanText(body.categoria || 'Naturaleza', 30);
  const desc = cleanText(body.desc, 450);

  if (!nombre || !ubicacion || !desc) {
    return { error: MESSAGES.PLACE_REQUIRED };
  }

  const distanciaCorta =
    cleanText(body.distanciaCorta || body.distanciaGrid || 'Centro', 35) ||
    'Centro';
  const distancia = cleanText(
    body.distancia || `A ${distanciaCorta} de Celendín`,
    120
  );
  const direccionCorta = cleanText(body.direccionCorta || ubicacion, 90);
  const altitudTexto =
    cleanText(body.altitudTexto || '2,625 m.s.n.m.', 30) || '2,625 m.s.n.m.';
  const precioTexto =
    cleanText(body.precioTexto || 'Ingreso Libre', 35) || 'Ingreso Libre';
  const etiquetaDestacado = cleanText(
    body.etiquetaDestacado || 'Nuevo Destino',
    35
  );
  const horario =
    cleanText(body.horario || '8:00 am – 5:00 pm', 80) || '8:00 am – 5:00 pm';
  const tiempoEstimado = cleanText(body.tiempoEstimado || horario, 80);
  const mapsQuery = cleanText(
    body.mapsQuery || `${nombre}, ${ubicacion}, Celendín, Cajamarca, Perú`,
    160
  );
  const mapEmbedUrl = cleanText(body.mapEmbedUrl, 600);
  const parsedCoords = extractCoordsFromText(mapEmbedUrl || mapsQuery);

  return {
    data: {
      id: cleanText(body.id, 60) || slugifyId('lugar', nombre),
      nombre,
      ubicacion,
      direccionCorta,
      distancia,
      distanciaCorta,
      distanciaGrid: distanciaCorta,
      altitudTexto,
      categoria,
      categoriaFiltro: cleanText(body.categoriaFiltro || categoria, 30),
      precioTexto,
      rating: '0.0',
      ratingSum: 0,
      resenasCount: 0,
      etiquetaDestacado,
      mapsLabel: `Google Maps: ${nombre}`.slice(0, 70),
      horario,
      tiempoEstimado,
      tips: {
        llevar: cleanText(
          body.tips?.llevar ||
            'Calzado cómodo, agua, bloqueador solar y cámara.',
          200
        ),
        mejorHorario: cleanText(body.tips?.mejorHorario || horario, 120),
        dificultad: cleanText(
          body.tips?.dificultad || 'Fácil – Moderada.',
          120
        ),
      },
      resenas: [],
      desc,
      historia: cleanText(body.historia, 450),
      actividades: cleanText(body.actividades, 300),
      imagen: cleanText(body.imagen, LIMITS.MAX_IMAGE_URL_LENGTH),
      mapEmbedUrl,
      lat: sanitizeCoord(body.lat, -90, 90) ?? parsedCoords.lat,
      lng: sanitizeCoord(body.lng, -180, 180) ?? parsedCoords.lng,
      mapsQuery,
      defaultSaved: false,
      esExperienciaHoy:
        body.esExperienciaHoy === true || body.esExperienciaHoy === 'true',
      orden: count + 1,
    },
  };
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

export function sanitizePlaceUpdate(
  rawBody: Omit<UpdatePlaceDTO, 'esExperienciaHoy'> & {
    esExperienciaHoy?: boolean | string;
  } = {}
): PlaceUpdateFields {
  const parsed = placeInputSchema.safeParse(rawBody);
  const body = parsed.success ? parsed.data : {};
  const updates: PlaceUpdateFields = {};

  if (typeof body.nombre === 'string' && body.nombre.trim()) {
    updates.nombre = body.nombre.trim().slice(0, 80);
    updates.mapsLabel = `Google Maps: ${updates.nombre}`.slice(0, 70);
  }
  if (typeof body.ubicacion === 'string' && body.ubicacion.trim()) {
    updates.ubicacion = body.ubicacion.trim().slice(0, 120);
    updates.direccionCorta = cleanText(
      body.direccionCorta || updates.ubicacion,
      90
    );
  } else if (typeof body.direccionCorta === 'string') {
    updates.direccionCorta = body.direccionCorta.trim().slice(0, 90);
  }
  if (typeof body.categoria === 'string' && body.categoria.trim()) {
    updates.categoria = body.categoria.trim().slice(0, 30);
    updates.categoriaFiltro = updates.categoria;
  }
  if (typeof body.distanciaCorta === 'string') {
    updates.distanciaCorta =
      body.distanciaCorta.trim().slice(0, 35) || 'Centro';
    updates.distanciaGrid = updates.distanciaCorta;
    updates.distancia = `A ${updates.distanciaCorta} de Celendín`;
  }
  if (typeof body.altitudTexto === 'string') {
    updates.altitudTexto = body.altitudTexto.trim().slice(0, 30) || '2,625 m';
  }
  if (typeof body.precioTexto === 'string') {
    updates.precioTexto = body.precioTexto.trim().slice(0, 35) || 'Libre';
  }
  if (typeof body.horario === 'string') {
    updates.horario = body.horario.trim().slice(0, 80);
  }
  if (typeof body.tiempoEstimado === 'string') {
    updates.tiempoEstimado = body.tiempoEstimado.trim().slice(0, 80);
  }
  if (typeof body.desc === 'string' && body.desc.trim()) {
    updates.desc = body.desc.trim().slice(0, 450);
  }
  if (typeof body.imagen === 'string') {
    updates.imagen = body.imagen.trim().slice(0, LIMITS.MAX_IMAGE_URL_LENGTH);
  }
  if (typeof body.mapEmbedUrl === 'string') {
    updates.mapEmbedUrl = body.mapEmbedUrl.trim().slice(0, 600);
  }
  if (typeof body.mapsQuery === 'string') {
    updates.mapsQuery = body.mapsQuery.trim().slice(0, 160);
  }

  const latVal = sanitizeCoord(body.lat, -90, 90);
  const lngVal = sanitizeCoord(body.lng, -180, 180);
  if (latVal !== undefined && lngVal !== undefined) {
    updates.lat = latVal;
    updates.lng = lngVal;
  } else if (typeof body.mapEmbedUrl === 'string' && body.mapEmbedUrl.trim()) {
    const parsedCoords = extractCoordsFromText(body.mapEmbedUrl);
    if (parsedCoords.lat !== undefined && parsedCoords.lng !== undefined) {
      updates.lat = parsedCoords.lat;
      updates.lng = parsedCoords.lng;
    }
  }

  if (body.esExperienciaHoy !== undefined) {
    updates.esExperienciaHoy =
      body.esExperienciaHoy === true || body.esExperienciaHoy === 'true';
  }
  if (body.tips && typeof body.tips === 'object') {
    updates.tips = {
      llevar: cleanText(
        body.tips.llevar || 'Calzado cómodo, agua y cámara.',
        200
      ),
      mejorHorario: cleanText(
        body.tips.mejorHorario || updates.horario || '8:00 am – 5:00 pm',
        120
      ),
      dificultad: cleanText(body.tips.dificultad || 'Fácil – Moderada', 120),
    };
  }
  return updates;
}
