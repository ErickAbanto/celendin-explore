import { EMPTY_PLACE_FORM } from '../constants/adminDefaults';
import type { PlaceFormState } from '../types/models';

export function extractPlaceNameFromMapInput(
  rawText: string
): string | undefined {
  const text = rawText.trim();
  if (!text) return undefined;

  const pbMatch = text.match(/!2s([^!"]+?)(?:!5e|!3m|!4v|"|&|$)/i);
  if (pbMatch?.[1]) {
    try {
      const decoded = decodeURIComponent(pbMatch[1].replace(/\+/g, ' ')).trim();
      if (decoded && !/^-?\d+(\.\d+)?$/.test(decoded)) return decoded;
    } catch {
      return pbMatch[1].trim();
    }
  }

  const placeMatch = text.match(/\/maps\/place\/([^/@?]+)/i);
  if (placeMatch?.[1]) {
    try {
      return decodeURIComponent(placeMatch[1].replace(/\+/g, ' ')).trim();
    } catch {
      return placeMatch[1].trim();
    }
  }

  return undefined;
}

export interface SmartPlaceDefaultsInput {
  nombre: string;
  categoria: string;
  ubicacion: string;
  distanciaCorta: string;
  altitudTexto: string;
  tiempoEstimado: string;
}

function cleanLocationPhrase(rawUbicacion: string): string {
  const cleaned = rawUbicacion
    .replace(/\s*·\s*/g, ', ')
    .replace(/,\s*Cajamarca$/i, '')
    .trim();
  return cleaned || 'Celendín';
}

export function buildSmartPlaceFields(
  current: PlaceFormState,
  input: SmartPlaceDefaultsInput
): Partial<PlaceFormState> {
  const nombre = (input.nombre || current.nombre || 'Este lugar').trim();
  const cat = (
    input.categoria ||
    current.categoria ||
    'Naturaleza'
  ).toLowerCase();
  const locationPhrase = cleanLocationPhrase(
    input.ubicacion || current.ubicacion || 'Celendín'
  );
  const altLabel = input.altitudTexto || '2,625 m';
  const altNum = Number(String(altLabel).replace(/[^\d]/g, '')) || 2625;
  const distKmMatch = String(input.distanciaCorta || '').match(/([\d.]+)\s*km/i);
  const distKm = distKmMatch ? Number(distKmMatch[1]) : 0;

  const isParkOrPlaza = /parque|plaza|alameda|bulevar|boulevard|sombrero/i.test(
    nombre
  );
  const isViewpoint =
    cat.includes('mirador') || /mirador|cerro|cruz|colina/i.test(nombre);
  const isWaterNature =
    cat.includes('catarata') ||
    cat.includes('aventura') ||
    /catarata|cascada|laguna|río|rio|cañón|cañon|baños|termas/i.test(nombre);
  const isCulture =
    cat.includes('cultura') ||
    cat.includes('arqueolog') ||
    /iglesia|templo|museo|ruina|chullpa|complejo/i.test(nombre);

  let defaultPrecio = 'Ingreso Libre';
  let defaultHorario = '8:00 am – 5:00 pm';
  let defaultMejorHorario = '8:00 am – 4:00 pm';
  let defaultDificultad = distKm >= 5 ? 'Moderada' : 'Fácil – Moderada';
  let defaultLlevar =
    altNum >= 2850
      ? 'Abrigo cortaviento, calzado cómodo, agua, bloqueador solar y cámara.'
      : 'Calzado cómodo, agua, bloqueador solar y cámara.';
  let defaultDesc = `${nombre} es un atractivo turístico ubicado en ${locationPhrase} (${altLabel}), ideal para recorrer y disfrutar del entorno natural de Celendín.`;

  if (isParkOrPlaza) {
    defaultPrecio = 'Libre';
    defaultHorario = 'Abierto las 24 horas';
    defaultMejorHorario = '9:00 am – 12:00 pm y 4:00 pm – 7:00 pm';
    defaultDificultad = 'Fácil (acceso urbano)';
    defaultLlevar = 'Ropa cómoda, bloqueador solar, agua y cámara fotográfica.';
    defaultDesc = `${nombre} es un espacio público y punto de descanso ubicado en ${locationPhrase} (${altLabel}), ideal para pasear, tomar fotografías y compartir en familia.`;
  } else if (isViewpoint) {
    defaultPrecio = 'Libre';
    defaultHorario = '6:00 am – 6:30 pm';
    defaultMejorHorario = '6:30 am – 9:30 am y 4:30 pm – 6:00 pm';
    defaultDificultad = distKm >= 3 ? 'Fácil – Moderada' : 'Fácil';
    defaultLlevar =
      'Abrigo ligero, calzado con buen agarre, agua y cámara fotográfica.';
    defaultDesc = `${nombre} es un mirador ubicado en ${locationPhrase} (${altLabel}), desde donde se aprecian vistas panorámicas de la ciudad de Celendín y sus valles.`;
  } else if (isWaterNature) {
    defaultPrecio = 'Ingreso Libre';
    defaultHorario = '7:00 am – 5:00 pm';
    defaultMejorHorario = '8:00 am – 2:30 pm';
    defaultDificultad = distKm >= 6 ? 'Moderada' : 'Fácil – Moderada';
    defaultLlevar =
      'Zapatillas antideslizantes, casaca impermeable, agua y cámara.';
    defaultDesc = `${nombre} es un atractivo natural en ${locationPhrase} (${altLabel}), destacado por su paisaje, aire puro y entorno ideal para caminatas y fotografía.`;
  } else if (isCulture) {
    defaultPrecio = /museo|arqueolog|ruina/i.test(nombre)
      ? 'Consultar ingreso'
      : 'Ingreso Libre';
    defaultHorario = '8:30 am – 5:00 pm';
    defaultMejorHorario = '9:00 am – 12:30 pm y 2:30 pm – 4:30 pm';
    defaultDificultad = 'Fácil';
    defaultLlevar = 'Calzado cómodo, agua, sombrero y cámara fotográfica.';
    defaultDesc = `${nombre} es un sitio de interés cultural e histórico en ${locationPhrase} (${altLabel}), representativo de la identidad y tradición de Celendín.`;
  }

  const isDefault = (val: string, emptyDefault: string) =>
    !val.trim() || val.trim() === emptyDefault.trim();

  const patch: Partial<PlaceFormState> = {};
  if (!current.precioTexto.trim()) patch.precioTexto = defaultPrecio;
  if (!current.desc.trim()) patch.desc = defaultDesc;
  if (isDefault(current.horario, EMPTY_PLACE_FORM.horario)) {
    patch.horario = defaultHorario;
  }
  if (isDefault(current.llevar, EMPTY_PLACE_FORM.llevar)) {
    patch.llevar = defaultLlevar;
  }
  if (isDefault(current.mejorHorario, EMPTY_PLACE_FORM.mejorHorario)) {
    patch.mejorHorario = defaultMejorHorario;
  }
  if (isDefault(current.dificultad, EMPTY_PLACE_FORM.dificultad)) {
    patch.dificultad = defaultDificultad;
  }
  return patch;
}
