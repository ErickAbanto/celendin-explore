import type { UpdatePlaceDTO } from '@shared/types';
import { LIMITS } from '../constants/limits';
import { extractCoordsFromText, sanitizeCoord } from '../utils/geo';
import { cleanText } from '../utils/helpers';
import { placeInputSchema, type PlaceUpdateFields } from './placeSchemas';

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
    updates.distanciaCorta = body.distanciaCorta.trim().slice(0, 35) || 'Centro';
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
