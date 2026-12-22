import type { CreatePlaceDTO, PlaceDTO } from '@shared/types';
import { LIMITS } from '../constants/limits';
import { MESSAGES } from '../constants/messages';
import { extractCoordsFromText, sanitizeCoord } from '../utils/geo';
import { cleanText, slugifyId } from '../utils/helpers';
import {
  formatReviewInput,
  placeInputSchema,
  type FormattedReviewResult,
  type PlaceUpdateFields,
} from './placeSchemas';
import { sanitizePlaceUpdate } from './placeUpdateSanitizer';

export {
  formatReviewInput,
  sanitizePlaceUpdate,
  type FormattedReviewResult,
  type PlaceUpdateFields,
};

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
