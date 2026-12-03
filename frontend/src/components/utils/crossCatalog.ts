import type { DirectoryItemDTO, PlaceDTO } from '../types/models';

export function normalizeCatalogTitle(value?: string | null): string {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function directoryItemToPlaceDTO(dir: DirectoryItemDTO): PlaceDTO {
  return {
    id: dir.id,
    _id: dir._id,
    nombre: dir.nombre,
    ubicacion: dir.direccion || 'Celendín',
    direccionCorta: dir.direccion || 'Celendín',
    distancia: 'En Celendín',
    distanciaCorta: 'Centro',
    distanciaGrid: 'Centro',
    altitudTexto: '2,625 m.s.n.m.',
    categoria: dir.categoria,
    categoriaFiltro: dir.categoria,
    precioTexto: dir.rangoPrecio || 'Consultar',
    rating: dir.rating || '0.0',
    ratingSum: Number(dir.ratingSum ?? 0),
    resenasCount: Number(dir.resenasCount ?? 0),
    etiquetaDestacado: dir.badge || dir.categoria,
    mapsLabel: `Google Maps: ${dir.nombre}`,
    horario: 'Horario comercial',
    tiempoEstimado: '30 min',
    tips: {
      llevar: 'Efectivo y cámara.',
      mejorHorario: 'Mañana y tarde',
      dificultad: 'Fácil',
    },
    resenas: [],
    desc: dir.especialidad || dir.nombre,
    imagen: dir.imagen || '',
    mapEmbedUrl: '',
    mapsQuery: `${dir.nombre}, ${dir.direccion || 'Celendín'}, Cajamarca, Perú`,
    defaultSaved: false,
    esExperienciaHoy: false,
    orden: dir.orden,
  };
}

export function placeToDirectoryItemDTO(place: PlaceDTO): DirectoryItemDTO {
  return {
    id: place.id,
    _id: place._id,
    categoria: place.categoria,
    badge: place.etiquetaDestacado || place.categoria,
    rangoPrecio: place.precioTexto || 'Consultar',
    nombre: place.nombre,
    verificado: true,
    rating: place.rating || '0.0',
    ratingSum: Number(place.ratingSum ?? 0),
    resenasCount: Number(place.resenasCount ?? 0),
    especialidad: place.desc || place.ubicacion,
    direccion: place.direccionCorta || place.ubicacion || 'Celendín',
    telefono: '+51976000000',
    whatsapp: '51976000000',
    imagen: place.imagen || '',
    orden: place.orden,
  };
}
