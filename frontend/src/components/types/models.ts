import type {
  DirectoryItemDTO,
  EmergencyNumberDTO,
  HomeBannerDTO,
  LanguageCode,
  PlaceDTO,
  TransportAgencyDTO,
  TransportType,
} from '@shared/types';

export type {
  CreateDirectoryItemDTO,
  CreateEmergencyNumberDTO,
  CreateHomeBannerDTO,
  CreatePlaceDTO,
  CreatePlaceReviewDTO,
  CreateTransportAgencyDTO,
  DirectoryItemDTO,
  EmergencyNumberDTO,
  HomeBannerDTO,
  HomeDestination,
  LanguageCode,
  PlaceDTO,
  PlaceReview,
  PlaceTip,
  TransportAgencyDTO,
  TransportType,
  UpdateDirectoryItemDTO,
  UpdateEmergencyNumberDTO,
  UpdateHomeBannerDTO,
  UpdatePlaceDTO,
  UpdateUserProfileDTO,
  UserProfileDTO,
} from '@shared/types';

export interface ThemeColors {
  background: string;
  card: string;
  cardAlt: string;
  cardActive: string;
  primary: string;
  primaryLight: string;
  primarySoft: string;
  accent: string;
  accentLight: string;
  pink: string;
  pinkSoft: string;
  button: string;
  text: string;
  textMain: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  success: string;
}

export type WeatherIconName =
  | 'thunderstorm'
  | 'rainy'
  | 'rainy-outline'
  | 'umbrella'
  | 'cloud'
  | 'cloud-outline'
  | 'partly-sunny'
  | 'cloudy-night'
  | 'moon'
  | 'sunny';

export interface WeatherClassification {
  desc: string;
  detailEs: string;
  detailEn: string;
  icon: WeatherIconName;
  iconColor: string;
}

export interface WeatherData extends WeatherClassification {
  temp: number;
  tempMax: number;
  tempMin: number;
  feelsLike: number;
  humidity: number;
  cloudCover: number;
  precipitation: number;
  rainProb: number;
  windspeed: number;
  updatedAt: string;
  latitude?: number;
  longitude?: number;
  locationLabel?: string;
  usingUserLocation?: boolean;
}

export type SearchKind = 'place' | 'directory' | 'transport' | 'emergency';

export interface SearchResultItem {
  id: string;
  nombre: string;
  categoria: string;
  categoriaRaw?: string;
  distanciaCorta: string;
  precioTexto: string;
  rating: string;
  imagen?: string;
  desc?: string;
  tipo?: TransportType;
  _searchKind?: SearchKind;
  _rawId?: string;
  _rawCategoria?: string;
  _rawTipo?: TransportType;
}

export type AdminTab = 'places' | 'directory' | 'perfil';
export type PerfilSubTab = 'emergencias' | 'transporte' | 'favoritos';
export type AdminMode = 'list' | 'view' | 'form';

export interface PlaceFormState {
  nombre: string;
  categoria: string;
  esExperienciaHoy: boolean;
  ubicacion: string;
  direccionCorta: string;
  distanciaCorta: string;
  altitudTexto: string;
  precioTexto: string;
  horario: string;
  tiempoEstimado: string;
  llevar: string;
  mejorHorario: string;
  dificultad: string;
  desc: string;
  imagen: string;
  mapEmbedUrl: string;
  lat: string;
  lng: string;
  mapsQuery: string;
}

export interface DirFormState {
  nombre: string;
  categoria: string;
  especialidad: string;
  direccion: string;
  rangoPrecio: string;
  telefono: string;
  imagen: string;
}

export interface SosFormState {
  titulo: string;
  numero: string;
  detalle: string;
}

export interface BusFormState {
  tipo: TransportType;
  empresa: string;
  ruta: string;
  terminal: string;
}

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  item?: T;
  place?: PlaceDTO;
}

export type RootTabParamList = {
  Inicio: undefined;
  Lugares:
    | {
        returnTo?: keyof RootTabParamList;
        lugarElegido?: string;
        targetPlaceId?: string;
        targetPlaceName?: string;
        targetCategory?: string;
        targetNonce?: number;
      }
    | undefined;
  Directorio:
    | {
        returnTo?: keyof RootTabParamList;
        targetDirectoryId?: string;
        targetCategory?: string;
        targetNonce?: number;
      }
    | undefined;
  'Perfil / Offline':
    | {
        returnTo?: keyof RootTabParamList;
        targetSection?: 'transport' | 'sos';
        targetTransportType?: TransportType;
        targetTransportId?: string;
        targetEmergencyId?: string;
        targetNonce?: number;
      }
    | undefined;
};

export type AdminEntityUnion =
  | PlaceDTO
  | DirectoryItemDTO
  | EmergencyNumberDTO
  | TransportAgencyDTO
  | HomeBannerDTO;

export type LocalizedPlace = PlaceDTO;
export type LocalizedDirectoryItem = DirectoryItemDTO;
export type LocalizedEmergency = EmergencyNumberDTO;
export type LocalizedTransport = TransportAgencyDTO;
export type AppLanguage = LanguageCode;

export type ThemeMode = 'light' | 'dark' | 'system';

export interface NotificationPreferences {
  general: boolean;
  newPlaces: boolean;
  waterfallsAndNature: boolean;
  culturalEvents: boolean;
  directoryUpdates: boolean;
  travelRecommendations: boolean;
}

export interface LocationPreferences {
  nearbyPlaces: boolean;
  calculateDistances: boolean;
}

export interface AppSettingsState {
  themeMode: ThemeMode;
  notifications: NotificationPreferences;
  location: LocationPreferences;
}

export type PlatformPermissionStatus =
  | 'granted'
  | 'denied'
  | 'prompt'
  | 'system_settings'
  | 'unavailable';

export type OfflineMapRadiusKm = 15 | 25 | 35;

export interface OfflineMapMetadata {
  downloaded: boolean;
  radiusKm: OfflineMapRadiusKm;
  tileCount: number;
  totalRequestedTiles: number;
  downloadedBytes: number;
  downloadedAt: string;
  centerLat: number;
  centerLng: number;
  zooms: number[];
}

export interface OfflineMapProgress {
  completed: number;
  total: number;
  bytes: number;
}

export interface CachedRoadStep {
  latitude: number;
  longitude: number;
  distanceMeters: number;
  durationSeconds: number;
  maneuverType: string;
  maneuverModifier?: string;
  roadName?: string;
}

export interface CachedRoadRoute {
  placeId: string;
  coordinates: [number, number][];
  distanceMeters: number;
  durationSeconds: number;
  steps: CachedRoadStep[];
  updatedAt: string;
}

export interface OfflineStreetWay {
  id: number;
  name: string;
  oneway: 'yes' | 'reverse' | 'no';
  roadClass: 'main' | 'street' | 'track';
  points: [number, number][];
}
