export type LanguageCode = 'es' | 'en';
export type TransportType = 'buses' | 'combis' | 'autos';
export type HomeDestination = 'Directorio' | 'Lugares' | 'Perfil / Offline';

export interface DeviceRatingEntry {
  deviceId: string;
  rating: number;
}

export interface PlaceTip {
  llevar?: string;
  mejorHorario?: string;
  dificultad?: string;
}

export interface PlaceReview {
  autor: string;
  fecha: string;
  rating: number;
  comentario: string;
}

export interface PlaceDTO {
  id: string;
  _id?: string;
  nombre: string;
  ubicacion: string;
  direccionCorta: string;
  distancia: string;
  distanciaCorta: string;
  distanciaGrid: string;
  altitudTexto: string;
  categoria: string;
  categoriaFiltro: string;
  categoriaRaw?: string;
  precioTexto: string;
  rating: string;
  ratingSum: number;
  resenasCount: number;
  etiquetaDestacado: string;
  mapsLabel: string;
  horario: string;
  tiempoEstimado: string;
  tips: PlaceTip;
  resenas: PlaceReview[];
  ratingsByDevice?: DeviceRatingEntry[];
  desc: string;
  historia?: string;
  actividades?: string;
  imagen: string;
  imagenUrl?: string;
  mapEmbedUrl: string;
  lat?: number;
  lng?: number;
  mapsQuery: string;
  defaultSaved: boolean;
  esExperienciaHoy: boolean;
  orden?: number;
}

export interface CreatePlaceDTO {
  id?: string;
  nombre: string;
  ubicacion: string;
  direccionCorta?: string;
  distancia?: string;
  distanciaCorta?: string;
  distanciaGrid?: string;
  altitudTexto?: string;
  categoria?: string;
  categoriaFiltro?: string;
  precioTexto?: string;
  etiquetaDestacado?: string;
  horario?: string;
  tiempoEstimado?: string;
  tips?: PlaceTip;
  desc: string;
  historia?: string;
  actividades?: string;
  imagen?: string;
  mapEmbedUrl?: string;
  lat?: number;
  lng?: number;
  mapsQuery?: string;
  esExperienciaHoy?: boolean;
}

export type UpdatePlaceDTO = Partial<CreatePlaceDTO>;

export interface CreatePlaceReviewDTO {
  rating: number;
  comentario?: string;
  autor?: string;
  deviceId?: string;
}

export interface DirectoryItemDTO {
  id: string;
  _id?: string;
  categoria: string;
  categoriaRaw?: string;
  badge: string;
  rangoPrecio: string;
  nombre: string;
  verificado: boolean;
  rating: string;
  ratingSum: number;
  resenasCount: number;
  especialidad: string;
  direccion: string;
  telefono: string;
  whatsapp: string;
  imagen: string;
  imagenUrl?: string;
  orden?: number;
  esDestacado?: boolean;
  etiquetaPromo?: string;
}

export interface CreateDirectoryItemDTO {
  id?: string;
  nombre: string;
  categoria?: string;
  badge?: string;
  rangoPrecio?: string;
  especialidad: string;
  direccion: string;
  telefono?: string;
  whatsapp?: string;
  imagen?: string;
  esDestacado?: boolean;
  etiquetaPromo?: string;
}

export type UpdateDirectoryItemDTO = Partial<CreateDirectoryItemDTO>;

export interface RateDirectoryItemDTO {
  rating: number;
}

export interface UserProfileDTO {
  deviceId: string;
  savedPlaceIds: string[];
  darkMode: boolean;
  language: LanguageCode;
  offlineReady: boolean;
}

export interface UpdateUserProfileDTO {
  savedPlaceIds?: string[];
  darkMode?: boolean;
  language?: LanguageCode;
  offlineReady?: boolean;
}

export interface HomeBannerDTO {
  id: string;
  etiqueta: string;
  titulo: string;
  subtitulo: string;
  destino: HomeDestination;
  orden?: number;
}

export interface CreateHomeBannerDTO {
  id?: string;
  etiqueta?: string;
  titulo: string;
  subtitulo?: string;
  destino?: HomeDestination;
}

export type UpdateHomeBannerDTO = Partial<CreateHomeBannerDTO>;

export interface EmergencyNumberDTO {
  id: string;
  titulo: string;
  numero: string;
  tel: string;
  detalle: string;
  orden?: number;
}

export interface CreateEmergencyNumberDTO {
  id?: string;
  titulo: string;
  numero: string;
  detalle?: string;
}

export type UpdateEmergencyNumberDTO = Partial<CreateEmergencyNumberDTO>;

export interface TransportAgencyDTO {
  id: string;
  tipo: TransportType;
  empresa: string;
  ruta: string;
  terminal: string;
  orden?: number;
}

export interface CreateTransportAgencyDTO {
  id?: string;
  tipo?: TransportType;
  empresa: string;
  ruta: string;
  terminal: string;
}

export type UpdateTransportAgencyDTO = Partial<CreateTransportAgencyDTO>;

export interface CultureItemDTO {
  nombre: string;
  categoria: string;
  etiqueta: string;
  desc: string;
  imagen: string;
  orden?: number;
}

export interface GalleryImageDTO {
  clave: string;
  titulo: string;
  subtitulo: string;
  imagen: string;
  orden?: number;
}

export interface HealthStatusDTO {
  ok: boolean;
  app: string;
  db: string;
}

export interface DeleteResultDTO {
  ok: boolean;
  id: string;
}

export interface ApiErrorResponse {
  error: string;
  limitReached?: boolean;
}

export type AdminRole = 'admin';

export interface AdminSessionUserDTO {
  id: string;
  email: string;
  role: AdminRole;
  twoFactorEnabled: boolean;
}

export interface AdminLoginRequestDTO {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface AdminLoginResponseDTO {
  authenticated: true;
  user: AdminSessionUserDTO;
  csrfToken: string;
  expiresAt: string;
}

export interface AdminSessionStatusDTO {
  authenticated: boolean;
  user: AdminSessionUserDTO | null;
  csrfToken?: string;
  expiresAt?: string;
}

export interface AdminChangePasswordRequestDTO {
  currentPassword: string;
  newPassword: string;
}

export interface AdminForgotPasswordRequestDTO {
  email: string;
}

export interface AdminVerifyResetCodeRequestDTO {
  email: string;
  code: string;
}

export interface AdminVerifyResetCodeResponseDTO {
  ok: true;
  resetToken: string;
  message: string;
}

export interface AdminResetPasswordRequestDTO {
  email: string;
  resetToken: string;
  newPassword: string;
}

export interface AdminStatsDTO {
  placesCount: number;
  directoryCount: number;
  bannersCount: number;
  emergenciesCount: number;
  transportCount: number;
  totalReviews: number;
}
