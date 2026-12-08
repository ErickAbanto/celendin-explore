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
  historia?: string;
  actividades?: string;
  especialidad?: string;
  categoria?: string;
  categoriaRaw?: string;
  categoriaFiltro?: string;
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
  mapsQuery?: string;
  ruta?: string;
  terminal?: string;
  detalle?: string;
  numero?: string;
  telefono?: string;
  whatsapp?: string;
  tips?: PlaceTip;
}

function collectPrimaryValues(item: SearchableFields): string[] {
  return [
    item.nombre,
    item.titulo,
    item.empresa,
    item.categoria,
    item.categoriaRaw,
    item.categoriaFiltro,
    item.badge,
    item.especialidad,
    item.ruta,
    item.terminal,
    item.detalle,
    item.numero,
  ].filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
}

function buildTokenVariants(token: string): string[] {
  const variants = [token];
  if (token.length >= 5 && token.endsWith('es')) {
    variants.push(token.slice(0, -2));
  } else if (token.length >= 4 && token.endsWith('s')) {
    variants.push(token.slice(0, -1));
  }
  return variants;
}

export function createSearchMatcher(searchQuery: string): {
  isSearching: boolean;
  textMatchesItem: (item: SearchableFields) => boolean;
  scoreItem: (item: SearchableFields) => number;
} {
  const rawQueryLower = cleanExact(searchQuery);
  const flexQueryLower = cleanKeepEnye(searchQuery);
  const isSearching = rawQueryLower.length > 0;
  const hasExplicitAccentOrEnye = /[áéíóúüñ]/i.test(searchQuery || '');

  const rawTokens = rawQueryLower.split(/\s+/).filter(Boolean);
  const flexTokens = flexQueryLower.split(/\s+/).filter(Boolean);

  const normalizeForMatch = (value: string): string =>
    hasExplicitAccentOrEnye ? cleanExact(value) : cleanKeepEnye(value);

  const textMatchesItem = (item: SearchableFields): boolean => {
    if (!isSearching) return true;
    const values = collectPrimaryValues(item);
    if (values.length === 0) return false;

    const combinedExact = values.map((v) => cleanExact(v)).join(' ');
    const combinedFlex = values.map((v) => cleanKeepEnye(v)).join(' ');

    if (hasExplicitAccentOrEnye) {
      return rawTokens.every((token) =>
        buildTokenVariants(token).some((v) => combinedExact.includes(v))
      );
    }

    return flexTokens.every((token) =>
      buildTokenVariants(token).some(
        (v) => combinedExact.includes(v) || combinedFlex.includes(v)
      )
    );
  };

  const scoreItem = (item: SearchableFields): number => {
    if (!isSearching) return 0;
    const primaryTitle = normalizeForMatch(
      item.nombre || item.titulo || item.empresa || ''
    );
    const categoryText = normalizeForMatch(
      [item.categoria, item.categoriaRaw, item.badge].filter(Boolean).join(' ')
    );
    const queryNorm = hasExplicitAccentOrEnye ? rawQueryLower : flexQueryLower;

    let score = 10;
    if (primaryTitle === queryNorm) score += 200;
    else if (primaryTitle.startsWith(queryNorm)) score += 120;
    else if (primaryTitle.includes(queryNorm)) score += 80;

    if (categoryText.includes(queryNorm)) score += 45;

    for (const token of flexTokens) {
      const variants = buildTokenVariants(token);
      if (variants.some((v) => primaryTitle.includes(v))) score += 25;
      else if (variants.some((v) => categoryText.includes(v))) score += 15;
    }

    return score;
  };

  return { isSearching, textMatchesItem, scoreItem };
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
  const { textMatchesItem, scoreItem } = createSearchMatcher(searchQuery);

  const scoredResults: { score: number; item: SearchResultItem }[] = [];

  for (const place of localizedPlaces) {
    if (textMatchesItem(place)) {
      scoredResults.push({
        score: scoreItem(place),
        item: {
          ...place,
          _searchKind: 'place' as const,
        },
      });
    }
  }

  for (const d of localizedDirectory) {
    if (textMatchesItem(d)) {
      scoredResults.push({
        score: scoreItem(d),
        item: {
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
        },
      });
    }
  }

  for (const b of localizedTransport) {
    const tipoLabel =
      b.tipo === 'combis'
        ? 'Combis'
        : b.tipo === 'autos'
        ? 'Autos'
        : 'Buses';
    const searchable: SearchableFields = {
      ...b,
      categoria: tipoLabel,
    };
    if (textMatchesItem(searchable)) {
      scoredResults.push({
        score: scoreItem(searchable),
        item: {
          id: `search-bus-${b.id}`,
          _rawId: b.id,
          _rawTipo: b.tipo || 'buses',
          _searchKind: 'transport' as const,
          tipo: b.tipo || 'buses',
          nombre: b.empresa,
          categoria: tipoLabel,
          distanciaCorta: b.terminal || 'Celendín',
          precioTexto: b.ruta || '',
          rating: '5.0',
        },
      });
    }
  }

  for (const e of localizedEmergencies) {
    const searchable: SearchableFields = {
      ...e,
      categoria: 'Emergencia SOS',
    };
    if (textMatchesItem(searchable)) {
      scoredResults.push({
        score: scoreItem(searchable),
        item: {
          id: `search-sos-${e.id}`,
          _rawId: e.id,
          _searchKind: 'emergency' as const,
          nombre: e.titulo,
          categoria: 'Emergencia SOS',
          distanciaCorta: e.detalle || 'Celendín',
          precioTexto: e.numero || '',
          rating: '5.0',
        },
      });
    }
  }

  scoredResults.sort((a, b) => b.score - a.score);
  return scoredResults.map((entry) => entry.item);
}

export function matchesPlaceCategory(
  item: {
    categoria?: string;
    categoriaRaw?: string;
    categoriaFiltro?: string;
  },
  categoryKey: string
): boolean {
  const target = cleanKeepEnye(categoryKey);
  if (!target || target === 'todo' || target === 'todos') return true;
  return [item.categoriaFiltro, item.categoriaRaw, item.categoria].some(
    (val) => typeof val === 'string' && cleanKeepEnye(val) === target
  );
}
