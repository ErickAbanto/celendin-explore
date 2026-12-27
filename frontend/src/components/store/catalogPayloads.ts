import {
  geocodePlaceInGoogle,
  resolvePlaceMapLink,
} from '../services/api';
import { normalizePhonePair } from '../utils/phone';
import {
  estimatePlaceMetricsFromCelendin,
  extractCoordsFromMapInput,
  geocodePlaceWithDetails,
  isGoogleMapsLink,
  reverseGeocodeCoords,
} from '../utils/placeGeocoding';
import type {
  ActionResult,
  BusFormState,
  CreateDirectoryItemDTO,
  CreatePlaceDTO,
  DirFormState,
  DirectoryItemDTO,
  HomeDestination,
  PlaceFormState,
  SosFormState,
} from '../types/models';

export function dbError(e: unknown): ActionResult<never> {
  const detail = e instanceof Error && e.message ? ` (${e.message})` : '';
  return {
    ok: false,
    error: `No se pudo guardar en la base de datos${detail}. Verifica tu conexión a internet e inténtalo de nuevo.`,
  };
}

export function normalizeDirectoryItem(
  item: DirectoryItemDTO
): DirectoryItemDTO {
  const cleanImagen =
    typeof item.imagen === 'string' && !item.imagen.startsWith('/images/')
      ? item.imagen
      : '';
  return {
    ...item,
    id: item.id || item._id || '',
    imagen: cleanImagen,
    imagenUrl: cleanImagen ? item.imagenUrl : '',
    rating: item.rating ?? '0.0',
    ratingSum: typeof item.ratingSum === 'number' ? item.ratingSum : 0,
    resenasCount: typeof item.resenasCount === 'number' ? item.resenasCount : 0,
  };
}

export function buildBannerPayload(input: {
  etiqueta?: string;
  titulo?: string;
  subtitulo?: string;
  destino?: HomeDestination;
}) {
  return {
    etiqueta: (
      String(input?.etiqueta || 'DESTACADO EN INICIO').trim() ||
      'DESTACADO EN INICIO'
    ).toUpperCase(),
    titulo: String(input?.titulo || '').trim(),
    subtitulo: String(input?.subtitulo || '').trim(),
    destino: (
      input?.destino === 'Lugares' || input?.destino === 'Perfil / Offline'
        ? input.destino
        : 'Directorio'
    ) as HomeDestination,
  };
}

export function buildPlacePayload(
  input: Partial<PlaceFormState>,
  isNew: boolean
): { error?: string; payload?: CreatePlaceDTO } {
  const nombre = String(input?.nombre || '').trim();
  const ubicacion = String(input?.ubicacion || '').trim();
  const desc = String(input?.desc || '').trim();
  const categoria = String(input?.categoria || 'Naturaleza').trim();
  if (!nombre || !ubicacion || !desc) {
    return {
      error: isNew
        ? 'Completa el nombre, ubicación y descripción.'
        : 'Nombre, ubicación y descripción son obligatorios.',
    };
  }

  const direccionCorta =
    String(input?.direccionCorta || ubicacion).trim() || ubicacion;
  const distanciaCorta =
    String(input?.distanciaCorta || 'Centro').trim() || 'Centro';
  const altitudTexto =
    String(input?.altitudTexto || '2,625 m').trim() || '2,625 m';
  const precioTexto = String(input?.precioTexto || 'Libre').trim() || 'Libre';
  const horario =
    String(input?.horario || '8:00 am – 5:00 pm').trim() ||
    '8:00 am – 5:00 pm';
  const tiempoEstimado = isNew
    ? String(input?.tiempoEstimado || '').trim() || horario
    : String(input?.tiempoEstimado || '').trim();
  const llevar =
    String(input?.llevar || 'Calzado cómodo, agua y cámara.').trim() ||
    'Calzado cómodo, agua y cámara.';
  const mejorHorario =
    String(input?.mejorHorario || horario).trim() || horario;
  const dificultad =
    String(input?.dificultad || 'Fácil – Moderada').trim() ||
    'Fácil – Moderada';
  const imagen = String(input?.imagen || '').trim();
  const mapEmbedUrl = String(input?.mapEmbedUrl || '').trim();
  const mapsQuery =
    String(input?.mapsQuery || '').trim() ||
    `${nombre}, ${ubicacion}, Celendín, Cajamarca, Perú`;

  const rawLat = Number(input?.lat);
  const rawLng = Number(input?.lng);
  const hasExplicitCoords =
    input?.lat !== undefined &&
    input?.lat !== '' &&
    input?.lng !== undefined &&
    input?.lng !== '' &&
    Number.isFinite(rawLat) &&
    Number.isFinite(rawLng) &&
    Math.abs(rawLat) <= 90 &&
    Math.abs(rawLng) <= 180;
  const extracted = extractCoordsFromMapInput(mapEmbedUrl || mapsQuery);
  const lat = hasExplicitCoords ? rawLat : extracted?.latitude;
  const lng = hasExplicitCoords ? rawLng : extracted?.longitude;

  return {
    payload: {
      nombre,
      ubicacion,
      direccionCorta,
      distancia: `A ${distanciaCorta} de Celendín`,
      distanciaCorta,
      distanciaGrid: distanciaCorta,
      altitudTexto,
      categoria,
      categoriaFiltro: categoria,
      precioTexto,
      horario,
      tiempoEstimado,
      tips: { llevar, mejorHorario, dificultad },
      desc,
      imagen,
      mapEmbedUrl,
      ...(lat !== undefined && lng !== undefined ? { lat, lng } : {}),
      mapsQuery,
      esExperienciaHoy: Boolean(input?.esExperienciaHoy),
    },
  };
}

export async function enrichPlaceInputBeforeSave(
  rawInput: Partial<PlaceFormState>,
  isNew: boolean
): Promise<{ error?: string; enriched?: Partial<PlaceFormState> }> {
  const nombre = String(rawInput?.nombre || '').trim();
  const desc = String(rawInput?.desc || '').trim();
  if (!nombre || !desc) {
    return {
      error: isNew
        ? 'Completa el nombre y la descripción.'
        : 'Nombre y descripción son obligatorios.',
    };
  }

  const next: Partial<PlaceFormState> = { ...rawInput };
  const mapUrl = String(next.mapEmbedUrl || '').trim();
  const mapsQuery = String(next.mapsQuery || '').trim();

  let latNum = Number(next.lat);
  let lngNum = Number(next.lng);
  let hasCoords =
    String(next.lat || '').trim() !== '' &&
    String(next.lng || '').trim() !== '' &&
    Number.isFinite(latNum) &&
    Number.isFinite(lngNum) &&
    Math.abs(latNum) <= 90 &&
    Math.abs(lngNum) <= 180;

  if (!hasCoords) {
    const fromText = extractCoordsFromMapInput(mapUrl || mapsQuery);
    if (fromText) {
      latNum = fromText.latitude;
      lngNum = fromText.longitude;
      hasCoords = true;
    } else if (isGoogleMapsLink(mapUrl)) {
      const resolved = await resolvePlaceMapLink(mapUrl).catch(() => null);
      if (
        resolved &&
        typeof resolved.lat === 'number' &&
        typeof resolved.lng === 'number'
      ) {
        latNum = resolved.lat;
        lngNum = resolved.lng;
        hasCoords = true;
      }
    }
  }

  let geoShortLoc: string | undefined;
  let geoFullLoc: string | undefined;

  if (!hasCoords) {
    const searchQ =
      mapsQuery ||
      [nombre, String(next.ubicacion || '').trim(), 'Celendín, Cajamarca, Perú']
        .filter(Boolean)
        .join(', ');
    const geo = await geocodePlaceWithDetails(searchQ, geocodePlaceInGoogle);
    if (geo) {
      latNum = geo.latitude;
      lngNum = geo.longitude;
      hasCoords = true;
      geoShortLoc = geo.shortLoc;
      geoFullLoc = geo.fullLoc;
    }
  }

  if (hasCoords) {
    next.lat = String(Number(latNum.toFixed(6)));
    next.lng = String(Number(lngNum.toFixed(6)));

    if (
      !String(next.ubicacion || '').trim() ||
      !String(next.direccionCorta || '').trim()
    ) {
      const rev = geoFullLoc
        ? { shortLoc: geoShortLoc || 'Celendín', fullLoc: geoFullLoc }
        : await reverseGeocodeCoords(latNum, lngNum);
      if (!String(next.ubicacion || '').trim()) {
        next.ubicacion = rev?.fullLoc || 'Celendín, Cajamarca';
      }
      if (!String(next.direccionCorta || '').trim()) {
        next.direccionCorta = rev?.shortLoc || 'Celendín';
      }
    }

    if (
      !String(next.distanciaCorta || '').trim() ||
      !String(next.altitudTexto || '').trim() ||
      !String(next.tiempoEstimado || '').trim()
    ) {
      const metrics = await estimatePlaceMetricsFromCelendin({
        latitude: latNum,
        longitude: lngNum,
      }).catch(() => null);
      if (metrics) {
        if (!String(next.distanciaCorta || '').trim()) {
          next.distanciaCorta = metrics.distanciaCorta;
        }
        if (!String(next.altitudTexto || '').trim() && metrics.altitudTexto) {
          next.altitudTexto = metrics.altitudTexto;
        }
        if (!String(next.tiempoEstimado || '').trim()) {
          next.tiempoEstimado = metrics.tiempoEstimado;
        }
      }
    }
  }

  if (!String(next.ubicacion || '').trim()) {
    next.ubicacion = 'Celendín, Cajamarca';
  }
  if (!String(next.direccionCorta || '').trim()) {
    next.direccionCorta = 'Celendín';
  }

  return { enriched: next };
}

export function buildDirectoryPayload(
  input: Partial<DirFormState>,
  isNew: boolean
): { error?: string; payload?: CreateDirectoryItemDTO } {
  const nombre = String(input?.nombre || '').trim();
  const especialidad = String(input?.especialidad || '').trim();
  const direccion = String(input?.direccion || '').trim();
  const categoria = String(input?.categoria || 'Gastronomía').trim();

  if (!nombre || !especialidad || !direccion) {
    return {
      error: isNew
        ? 'Completa el nombre, especialidad y dirección.'
        : 'Nombre, especialidad y dirección son obligatorios.',
    };
  }

  const { telefono, whatsapp } = normalizePhonePair(input?.telefono);
  const rangoPrecio =
    String(input?.rangoPrecio || 'S/ 15 - S/ 40').trim() || 'S/ 15 - S/ 40';
  const imagen = String(input?.imagen || '').trim();

  return {
    payload: {
      nombre,
      categoria,
      badge: categoria,
      especialidad,
      direccion,
      rangoPrecio,
      telefono,
      whatsapp,
      imagen,
      esDestacado: Boolean(input?.esDestacado),
      etiquetaPromo: String(input?.etiquetaPromo || '').trim(),
    },
  };
}

export function buildSosPayload(input: Partial<SosFormState>) {
  const numero = String(input?.numero || '').trim();
  return {
    titulo: String(input?.titulo || '').trim(),
    numero,
    tel: numero.replace(/\D/g, '') || numero,
    detalle:
      String(input?.detalle || '').trim() ||
      'Atención de emergencias en Celendín',
  };
}

export const SOS_REQUIRED_ERROR: ActionResult<never> = {
  ok: false,
  error: 'El nombre de la institución y el teléfono son obligatorios.',
};

export function buildBusPayload(input: Partial<BusFormState>) {
  return {
    tipo: (
      input?.tipo === 'combis' || input?.tipo === 'autos' ? input.tipo : 'buses'
    ) as 'buses' | 'combis' | 'autos',
    empresa: String(input?.empresa || '').trim(),
    ruta: String(input?.ruta || '').trim(),
    terminal: String(input?.terminal || '').trim(),
  };
}

export const BUS_REQUIRED_ERROR: ActionResult<never> = {
  ok: false,
  error: 'Completa el nombre de la agencia, ruta y dirección.',
};
