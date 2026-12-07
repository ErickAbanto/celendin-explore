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
import { cleanText, slugifyId } from '../utils/helpers';

function sanitizeCoord(
  value: unknown,
  min: number,
  max: number
): number | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const num = Number(value);
  if (!Number.isFinite(num) || num < min || num > max) return undefined;
  return Number(num.toFixed(6));
}

const OLC_ALPHABET = '23456789CFGHJMPQRVWX';

function decodeCelendinPlusCode(raw: string): { lat?: number; lng?: number } {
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

export function extractCoordsFromText(
  raw?: string
): { lat?: number; lng?: number } {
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

export interface FormattedReviewResult {
  rating: number;
  deviceId: string;
  reviewEntry: PlaceReview | null;
}

export function formatReviewInput(
  body: Partial<CreatePlaceReviewDTO> = {}
): FormattedReviewResult {
  const rating = Math.min(
    5,
    Math.max(1, Math.round(Number(body?.rating) || 5))
  );
  const deviceId = cleanText(body?.deviceId || '', 64);
  const autor = cleanText(body?.autor || 'Viajero Explorador', 35);
  const comentario = cleanText(body?.comentario || '', 180);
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
  body: Partial<CreatePlaceDTO> = {},
  count = 0
): { error?: string; data?: PlaceDTO } {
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
  const historia = cleanText(body.historia, 450);
  const actividades = cleanText(body.actividades, 300);
  const imagen = cleanText(body.imagen, LIMITS.MAX_IMAGE_URL_LENGTH);
  const mapsQuery = cleanText(
    body.mapsQuery || `${nombre}, ${ubicacion}, Celendín, Cajamarca, Perú`,
    160
  );
  const mapEmbedUrl = cleanText(body.mapEmbedUrl, 600);
  const parsedCoords = extractCoordsFromText(mapEmbedUrl || mapsQuery);
  const lat = sanitizeCoord(body.lat, -90, 90) ?? parsedCoords.lat;
  const lng = sanitizeCoord(body.lng, -180, 180) ?? parsedCoords.lng;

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
      historia,
      actividades,
      imagen,
      mapEmbedUrl,
      lat,
      lng,
      mapsQuery,
      defaultSaved: false,
      esExperienciaHoy: Boolean(body.esExperienciaHoy),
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
  body: Omit<UpdatePlaceDTO, 'esExperienciaHoy'> & {
    esExperienciaHoy?: boolean | string;
  } = {}
): PlaceUpdateFields {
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
    const parsed = extractCoordsFromText(body.mapEmbedUrl);
    if (parsed.lat !== undefined && parsed.lng !== undefined) {
      updates.lat = parsed.lat;
      updates.lng = parsed.lng;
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
