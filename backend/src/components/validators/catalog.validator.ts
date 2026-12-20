import { z } from 'zod';
import type {
  CreateEmergencyNumberDTO,
  CreateHomeBannerDTO,
  CreateTransportAgencyDTO,
  HomeDestination,
  TransportType,
} from '@shared/types';
import { HOME_DESTINATIONS, TRANSPORT_TYPES } from '../constants/enums';
import { cleanText } from '../utils/helpers';

const bannerSchema = z
  .object({
    etiqueta: z.string().optional(),
    titulo: z.string().optional(),
    subtitulo: z.string().optional(),
    destino: z.string().optional(),
  })
  .passthrough();

const emergencySchema = z
  .object({
    titulo: z.string().optional(),
    numero: z.string().optional(),
    detalle: z.string().optional(),
  })
  .passthrough();

const transportSchema = z
  .object({
    tipo: z.string().optional(),
    empresa: z.string().optional(),
    ruta: z.string().optional(),
    terminal: z.string().optional(),
  })
  .passthrough();

export function sanitizeBanner(rawBody: Partial<CreateHomeBannerDTO> = {}) {
  const parsed = bannerSchema.safeParse(rawBody);
  const body = parsed.success ? parsed.data : {};
  const destino: HomeDestination = HOME_DESTINATIONS.includes(
    body.destino as HomeDestination
  )
    ? (body.destino as HomeDestination)
    : 'Directorio';

  return {
    etiqueta: (cleanText(body.etiqueta, 40) || 'DESTACADO').toUpperCase(),
    titulo: cleanText(body.titulo, 80),
    subtitulo: cleanText(body.subtitulo, 200),
    destino,
  };
}

export function sanitizeEmergency(
  rawBody: Partial<CreateEmergencyNumberDTO> = {}
) {
  const parsed = emergencySchema.safeParse(rawBody);
  const body = parsed.success ? parsed.data : {};
  const numero = cleanText(body.numero, 25);
  return {
    titulo: cleanText(body.titulo, 80),
    numero,
    tel: numero.replace(/\D/g, '') || numero,
    detalle:
      cleanText(body.detalle, 140) || 'Atención de emergencias en Celendín',
  };
}

export function sanitizeTransport(
  rawBody: Partial<CreateTransportAgencyDTO> = {}
) {
  const parsed = transportSchema.safeParse(rawBody);
  const body = parsed.success ? parsed.data : {};
  const tipo: TransportType = TRANSPORT_TYPES.includes(
    body.tipo as TransportType
  )
    ? (body.tipo as TransportType)
    : 'buses';

  return {
    tipo,
    empresa: cleanText(body.empresa, 80),
    ruta: cleanText(body.ruta, 140),
    terminal: cleanText(body.terminal, 140),
  };
}

export function getMissingRequiredFields<T extends Record<string, unknown>>(
  data: T,
  required: readonly (keyof T)[] = []
): (keyof T)[] {
  return required.filter((k) => !data[k]);
}
