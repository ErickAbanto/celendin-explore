import type {
  HomeDestination,
  LanguageCode,
  TransportType,
} from '@shared/types';

export const HOME_DESTINATIONS: readonly HomeDestination[] = [
  'Directorio',
  'Lugares',
  'Perfil / Offline',
];

export const TRANSPORT_TYPES: readonly TransportType[] = [
  'buses',
  'combis',
  'autos',
];

export const LANGUAGES: readonly LanguageCode[] = ['es', 'en'];
