import type {
  DirectoryItemDTO,
  EmergencyNumberDTO,
  PlaceDTO,
  PlaceTip,
  SearchResultItem,
  TransportAgencyDTO,
} from '../types/models';

export const cleanExact = (str?: string | null): string =>
  String(str || '').toLowerCase().trim();

// Quita tildes vocales pero CONSERVA intacta la letra ñ
export const cleanKeepEnye = (str?: string | null): string =>
  String(str || '')
    .toLowerCase()
    .replace(/ñ/g, '__ENYE__')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/__ENYE__/g, 'ñ')
    .trim();

export interface SearchableFields {
  nombre?: string;
  titulo?: string;
  empresa?: string;
  desc?: string;
  especialidad?: string;
  categoria?: string;
  categoriaRaw?: string;
  badge?: string;
  ubicacion?: string;
  direccionCorta?: string;
  direccion?: string;
  distanciaCorta?: string;
  precioTexto?: string;
  rangoPrecio?: string;
  horario?: string;
  tiempoEstimado?: string;
  altitudTexto?: string;
  ruta?: string;
  terminal?: string;
  detalle?: string;
  numero?: string;
  telefono?: string;
  tips?: PlaceTip;
}

export function createSearchMatcher(searchQuery: string): {
  isSearching: boolean;
  textMatchesItem: (item: SearchableFields) => boolean;
} {
  const rawQueryLower = cleanExact(searchQuery);
  const flexQueryLower = cleanKeepEnye(searchQuery);
  const isSearching = rawQueryLower.length > 0;
  const hasExplicitAccentOrEnye = /[áéíóúüñ]/i.test(searchQuery || '');

  const valueMatchesQuery = (val?: string): boolean => {
    if (!isSearching) return true;
    const text = String(val || '');
    if (!text) return false;
    if (hasExplicitAccentOrEnye) {
      return cleanExact(text).includes(rawQueryLower);
    }
    return (
      cleanExact(text).includes(rawQueryLower) ||
      cleanKeepEnye(text).includes(flexQueryLower)
    );
  };

  const textMatchesItem = (item: SearchableFields): boolean => {
    if (!isSearching) return true;
    return [
      item.nombre,
      item.titulo,
      item.empresa,
      item.desc,
      item.especialidad,
      item.categoria,
      item.categoriaRaw,
      item.badge,
      item.ubicacion,
      item.direccionCorta,
      item.direccion,
      item.distanciaCorta,
      item.precioTexto,
      item.rangoPrecio,
      item.horario,
      item.tiempoEstimado,
      item.altitudTexto,
      item.ruta,
      item.terminal,
      item.detalle,
      item.numero,
      item.telefono,
      item.tips?.llevar,
      item.tips?.dificultad,
      item.tips?.mejorHorario,
    ].some((v) => valueMatchesQuery(v));
  };

  return { isSearching, textMatchesItem };
}

export interface GlobalSearchInput {
  searchQuery: string;
  localizedPlaces: PlaceDTO[];
  localizedDirectory: DirectoryItemDTO[];
  localizedTransport: TransportAgencyDTO[];
  localizedEmergencies: EmergencyNumberDTO[];
}

export function buildGlobalSearchResults({
  searchQuery,
  localizedPlaces,
  localizedDirectory,
  localizedTransport,
  localizedEmergencies,
}: GlobalSearchInput): SearchResultItem[] {
  const { textMatchesItem } = createSearchMatcher(searchQuery);

  const matchedPlaces: SearchResultItem[] = localizedPlaces
    .filter((item) => textMatchesItem(item))
    .map((item) => ({
      ...item,
      _searchKind: 'place' as const,
    }));

  const matchedDirectory: SearchResultItem[] = localizedDirectory
    .filter((d) => textMatchesItem(d))
    .map((d) => ({
      id: `search-dir-${d.id}`,
      _rawId: d.id,
      _rawCategoria: d.categoriaRaw || d.categoria,
      _searchKind: 'directory' as const,
      nombre: d.nombre,
      categoria: d.badge || d.categoria || 'Directorio',
      distanciaCorta: d.direccion || 'Celendín',
      precioTexto: d.rangoPrecio || d.telefono || '',
      rating: d.rating || '0.0',
      imagen: d.imagen,
      desc: d.especialidad || '',
    }));

  const matchedTransport: SearchResultItem[] = localizedTransport
    .filter((b) => textMatchesItem(b))
    .map((b) => ({
      id: `search-bus-${b.id}`,
      _rawId: b.id,
      _rawTipo: b.tipo || 'buses',
      _searchKind: 'transport' as const,
      tipo: b.tipo || 'buses',
      nombre: b.empresa,
      categoria:
        b.tipo === 'combis'
          ? 'Combis'
          : b.tipo === 'autos'
          ? 'Autos'
          : 'Buses',
      distanciaCorta: b.terminal || 'Celendín',
      precioTexto: b.ruta || '',
      rating: '5.0',
    }));

  const matchedEmergencies: SearchResultItem[] = localizedEmergencies
    .filter((e) => textMatchesItem(e))
    .map((e) => ({
      id: `search-sos-${e.id}`,
      _rawId: e.id,
      _searchKind: 'emergency' as const,
      nombre: e.titulo,
      categoria: 'Emergencia SOS',
      distanciaCorta: e.detalle || 'Celendín',
      precioTexto: e.numero || '',
      rating: '5.0',
    }));

  return [
    ...matchedPlaces,
    ...matchedDirectory,
    ...matchedTransport,
    ...matchedEmergencies,
  ];
}
