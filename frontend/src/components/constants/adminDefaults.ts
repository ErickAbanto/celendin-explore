import type {
  AdminTab,
  BusFormState,
  DirFormState,
  PerfilSubTab,
  PlaceFormState,
  SosFormState,
  TransportType,
} from '../types/models';

export const PLACE_CATEGORIES: readonly string[] = [
  'Naturaleza',
  'Miradores',
  'Cataratas',
  'Cultura',
  'Arqueología',
  'Aventura',
];

export const DIR_CATEGORIES: readonly string[] = [
  'Gastronomía',
  'Restaurantes',
  'Pollerías',
  'Chocolaterías',
  'Cafeterías',
  'Artesanía',
  'Hoteles',
];

export const PERFIL_SECTIONS: readonly { key: PerfilSubTab; label: string }[] = [
  { key: 'emergencias', label: 'Emergencias' },
  { key: 'transporte', label: 'Transporte' },
  { key: 'favoritos', label: 'Favoritos' },
];

export const TRANSPORT_TYPES: readonly { key: TransportType; label: string }[] =
  [
    { key: 'buses', label: 'Buses' },
    { key: 'combis', label: 'Combis' },
    { key: 'autos', label: 'Autos' },
  ];

export const ROUTE_TABS: readonly {
  key: AdminTab;
  label: string;
  icon: 'location-outline' | 'restaurant-outline' | 'settings-outline';
}[] = [
  { key: 'places', label: 'Lugares', icon: 'location-outline' },
  { key: 'directory', label: 'Directorio', icon: 'restaurant-outline' },
  { key: 'perfil', label: 'Ajustes', icon: 'settings-outline' },
];

export const IMAGE_URL_REGEX = /^https?:\/\/\S+$/i;

export const EMPTY_PLACE_FORM: PlaceFormState = {
  nombre: '',
  categoria: 'Naturaleza',
  esExperienciaHoy: false,
  ubicacion: '',
  direccionCorta: '',
  distanciaCorta: '',
  altitudTexto: '',
  precioTexto: '',
  horario: '8:00 am – 5:00 pm',
  tiempoEstimado: '',
  llevar: 'Calzado cómodo, agua y cámara.',
  mejorHorario: '8:00 am – 5:00 pm',
  dificultad: 'Fácil – Moderada',
  desc: '',
  imagen: '',
  mapEmbedUrl: '',
  lat: '',
  lng: '',
  mapsQuery: '',
};

export const EMPTY_DIR_FORM: DirFormState = {
  nombre: '',
  categoria: 'Gastronomía',
  especialidad: '',
  direccion: '',
  rangoPrecio: 'S/ 15 - S/ 45',
  telefono: '',
  imagen: '',
  esDestacado: false,
  etiquetaPromo: '',
};

export const EMPTY_SOS_FORM: SosFormState = {
  titulo: '',
  numero: '',
  detalle: '',
};

export const EMPTY_BUS_FORM: BusFormState = {
  tipo: 'buses',
  empresa: '',
  ruta: '',
  terminal: '',
};
