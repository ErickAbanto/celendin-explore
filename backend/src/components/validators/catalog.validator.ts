import type {
  CreateEmergencyNumberDTO,
  CreateHomeBannerDTO,
  CreateTransportAgencyDTO,
  HomeDestination,
  TransportType,
} from '@shared/types';
import { HOME_DESTINATIONS, TRANSPORT_TYPES } from '../constants/enums';
import { cleanText } from '../utils/helpers';

export function sanitizeBanner(body: Partial<CreateHomeBannerDTO> = {}) {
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
  body: Partial<CreateEmergencyNumberDTO> = {}
) {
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
  body: Partial<CreateTransportAgencyDTO> = {}
) {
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
