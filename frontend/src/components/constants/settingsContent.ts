import Constants from 'expo-constants';
import type {
  LocationPreferences,
  NotificationPreferences,
  ThemeMode,
} from '../types/models';

export const DEVELOPER_NAME = 'Erick Alexander Atalaya Abanto';
export const SUPPORT_EMAIL = 'aeriatab@gmail.com';
export const PRIVACY_POLICY_URL = 'https://celendin-explore.onrender.com/privacy';

export function getCopyrightNotice(isEn: boolean): string {
  const year = new Date().getFullYear();
  return isEn
    ? `© ${year} ${DEVELOPER_NAME}. All rights reserved (app code & design).`
    : `© ${year} ${DEVELOPER_NAME}. Todos los derechos reservados (código y diseño de la app).`;
}

export function getThirdPartyImagesNotice(isEn: boolean): string {
  return isEn
    ? 'Reference images shown in this app belong to their respective authors and public internet sources.'
    : 'Las imágenes referenciales mostradas en la app pertenecen a sus respectivos autores y fuentes públicas de internet.';
}

export interface AppearanceOptionMeta {
  key: ThemeMode;
  icon: 'sun' | 'moon' | 'smartphone';
  titleEs: string;
  titleEn: string;
  descEs: string;
  descEn: string;
}

export const APPEARANCE_OPTIONS: readonly AppearanceOptionMeta[] = [
  {
    key: 'system',
    icon: 'smartphone',
    titleEs: 'Usar tema del sistema',
    titleEn: 'Use system theme',
    descEs: 'Se adapta automáticamente al modo claro u oscuro de tu teléfono.',
    descEn: 'Automatically adapts to your phone light or dark mode.',
  },
  {
    key: 'light',
    icon: 'sun',
    titleEs: 'Tema claro',
    titleEn: 'Light theme',
    descEs: 'Interfaz luminosa ideal para recorridos de día.',
    descEn: 'Bright interface ideal for daytime exploration.',
  },
  {
    key: 'dark',
    icon: 'moon',
    titleEs: 'Tema oscuro',
    titleEn: 'Dark theme',
    descEs: 'Fondo negro verdoso que reduce la fatiga visual.',
    descEn: 'Deep greenish-dark background to reduce eye strain.',
  },
];

export interface NotificationOptionMeta {
  key: keyof NotificationPreferences;
  icon: 'bell' | 'map-pin' | 'droplet' | 'calendar' | 'briefcase' | 'compass';
  titleEs: string;
  titleEn: string;
  descEs: string;
  descEn: string;
}

export const NOTIFICATION_OPTIONS: readonly NotificationOptionMeta[] = [
  {
    key: 'general',
    icon: 'bell',
    titleEs: 'Notificaciones generales',
    titleEn: 'General notifications',
    descEs: 'Avisos esenciales sobre tu guía y mejoras de la aplicación.',
    descEn: 'Essential alerts about your guide and app improvements.',
  },
  {
    key: 'newPlaces',
    icon: 'map-pin',
    titleEs: 'Nuevos lugares turísticos',
    titleEn: 'New tourist places',
    descEs: 'Recibe alertas cuando se publiquen nuevos destinos en Celendín.',
    descEn: 'Get notified when new destinations in Celendín are published.',
  },
  {
    key: 'waterfallsAndNature',
    icon: 'droplet',
    titleEs: 'Nuevas cataratas y atractivos naturales',
    titleEn: 'New waterfalls & natural attractions',
    descEs: 'Novedades sobre cataratas, miradores y rutas al aire libre.',
    descEn: 'Updates on waterfalls, viewpoints and outdoor nature routes.',
  },
  {
    key: 'culturalEvents',
    icon: 'calendar',
    titleEs: 'Eventos culturales y festividades',
    titleEn: 'Cultural events & festivities',
    descEs: 'Recordatorios de ferias, fiestas patronales y tradiciones locales.',
    descEn: 'Reminders for fairs, local festivals and cultural traditions.',
  },
  {
    key: 'directoryUpdates',
    icon: 'briefcase',
    titleEs: 'Novedades del directorio',
    titleEn: 'Directory updates',
    descEs: 'Nuevos restaurantes, cafeterías, artesanías y hospedajes.',
    descEn: 'New restaurants, cafés, craft shops and local hotels.',
  },
  {
    key: 'travelRecommendations',
    icon: 'compass',
    titleEs: 'Recomendaciones turísticas',
    titleEn: 'Travel recommendations',
    descEs: 'Sugerencias según clima, temporada y rutas recomendadas.',
    descEn: 'Tips based on weather, season and recommended trails.',
  },
];

export interface LocationToggleMeta {
  key: keyof LocationPreferences;
  icon: 'compass' | 'navigation';
  titleEs: string;
  titleEn: string;
  descEs: string;
  descEn: string;
}

export const LOCATION_PREF_OPTIONS: readonly LocationToggleMeta[] = [
  {
    key: 'nearbyPlaces',
    icon: 'compass',
    titleEs: 'Mostrar lugares cercanos',
    titleEn: 'Show nearby places',
    descEs: 'Prioriza atractivos y servicios próximos a tu ubicación actual.',
    descEn: 'Prioritizes attractions and services near your current location.',
  },
  {
    key: 'calculateDistances',
    icon: 'navigation',
    titleEs: 'Utilizar ubicación para calcular distancias',
    titleEn: 'Use location to calculate distances',
    descEs: 'Estima el recorrido aproximado desde donde te encuentras.',
    descEn: 'Estimates approximate distance from your current position.',
  },
];

export interface FaqEntry {
  id: string;
  questionEs: string;
  questionEn: string;
  answerEs: string;
  answerEn: string;
}

export const FAQ_ITEMS: readonly FaqEntry[] = [
  {
    id: 'faq-offline',
    questionEs: '¿Puedo consultar lugares guardados sin conexión?',
    questionEn: 'Can I view saved places offline?',
    answerEs:
      'Sí. Explora Celendín guarda en caché local los lugares, directorio, emergencias y transporte sincronizados recientemente para que puedas consultarlos cuando pierdas señal en ruta.',
    answerEn:
      'Yes. Explora Celendín caches synced places, directory items, emergency numbers and transport info locally so you can access them on trails without signal.',
  },
  {
    id: 'faq-saved',
    questionEs: '¿Cómo guardo o quito un destino de Mis lugares guardados?',
    questionEn: 'How do I save or remove a destination from My Saved Places?',
    answerEs:
      'Toca el icono de corazón en cualquier tarjeta o dentro del detalle del lugar. Tus favoritos aparecen de inmediato en Inicio y en tu Perfil.',
    answerEn:
      'Tap the heart icon on any card or inside a place detail screen. Your favorites immediately appear on Home and in your Profile.',
  },
  {
    id: 'faq-transport',
    questionEs: '¿Dónde veo los horarios y terminales hacia Cajamarca?',
    questionEn: 'Where can I check schedules and terminals to Cajamarca?',
    answerEs:
      'En la sección Perfil encontrarás la tarjeta Transporte a Cajamarca con información de buses, combis y autos colectivos.',
    answerEn:
      'In the Profile tab you will find the Transport to Cajamarca section with bus, combi and shared car terminal details.',
  },
  {
    id: 'faq-sos',
    questionEs: '¿Cómo funciona el botón SOS?',
    questionEn: 'How does the SOS button work?',
    answerEs:
      'El botón SOS en tu Perfil abre los números oficiales de emergencia de Celendín (PNP, Hospital de Apoyo y SAMU) para realizar una llamada directa.',
    answerEn:
      'The SOS button on your Profile opens official Celendín emergency contacts (Police, Support Hospital and SAMU) for direct dialing.',
  },
  {
    id: 'faq-theme',
    questionEs: '¿Cómo se guarda mi tema e idioma seleccionado?',
    questionEn: 'How are my selected theme and language saved?',
    answerEs:
      'Las preferencias se almacenan automáticamente en tu dispositivo y se conservan al cerrar y volver a abrir la aplicación.',
    answerEn:
      'Your preferences are automatically saved on your device and preserved across app restarts.',
  },
];

export interface HelpTopic {
  id: string;
  icon: 'compass' | 'map-pin' | 'shield' | 'sliders';
  titleEs: string;
  titleEn: string;
  bodyEs: string;
  bodyEn: string;
}

export const HELP_CENTER_TOPICS: readonly HelpTopic[] = [
  {
    id: 'help-discover',
    icon: 'compass',
    titleEs: 'Explorar atractivos y rutas',
    titleEn: 'Explore attractions & routes',
    bodyEs:
      'Usa las categorías en Inicio y Lugares para filtrar cataratas, miradores, cultura y aventura. Cada destino incluye altitud, tiempo estimado, recomendaciones y mapa.',
    bodyEn:
      'Use category chips on Home and Places to filter waterfalls, viewpoints, culture and adventure. Each destination includes altitude, tips and maps.',
  },
  {
    id: 'help-directory',
    icon: 'map-pin',
    titleEs: 'Contactar negocios del directorio',
    titleEn: 'Contact directory businesses',
    bodyEs:
      'En Directorio puedes llamar por teléfono o iniciar un chat de WhatsApp directo con restaurantes, chocolaterías, artesanos y hospedajes de Celendín.',
    bodyEn:
      'In Directory you can place a phone call or start a direct WhatsApp chat with local restaurants, chocolate shops, craft stores and hotels.',
  },
  {
    id: 'help-safety',
    icon: 'shield',
    titleEs: 'Emergencias y seguridad en ruta',
    titleEn: 'Emergencies & trail safety',
    bodyEs:
      'Revisa el clima en vivo desde Inicio antes de salir y ten siempre a mano el acceso SOS en tu Perfil.',
    bodyEn:
      'Check live weather from Home before departing and keep the SOS button in Profile handy at all times.',
  },
  {
    id: 'help-prefs',
    icon: 'sliders',
    titleEs: 'Personalización y permisos',
    titleEn: 'Customization & permissions',
    bodyEs:
      'Desde Configuración puedes alternar entre tema claro, oscuro o del sistema, cambiar entre Español e Inglés y administrar tus permisos reales de ubicación y notificaciones.',
    bodyEn:
      'From Settings you can switch between light, dark or system theme, toggle Spanish/English and manage real location and notification permissions.',
  },
];

export interface AppVersionMetadata {
  appName: string;
  version: string;
  buildNumber: string;
  updatedDateEs: string;
  updatedDateEn: string;
  releaseNotesEs: readonly string[];
  releaseNotesEn: readonly string[];
}

export function getAppVersionMetadata(): AppVersionMetadata {
  const expoConfig = Constants.expoConfig;
  const version = expoConfig?.version || '1.0.0';
  const androidCode = expoConfig?.android?.versionCode;
  const iosBuild = expoConfig?.ios?.buildNumber;
  const buildNumber = String(androidCode ?? iosBuild ?? '100');

  return {
    appName: 'Explora Celendín',
    version,
    buildNumber,
    updatedDateEs: 'Diciembre 2026',
    updatedDateEn: 'December 2026',
    releaseNotesEs: [
      'Nueva pantalla independiente de Configuración organizada por categorías.',
      'Soporte global para Tema claro, Tema oscuro y Tema del sistema.',
      'Control independiente de preferencias de notificaciones y permisos reales del sistema.',
      'Perfil más limpio y enfocado en tu identidad de viajero y lugares guardados.',
    ],
    releaseNotesEn: [
      'New dedicated Settings screen organized by clear categories.',
      'Global support for Light, Dark and System theme modes.',
      'Independent notification toggles and real platform permission checks.',
      'Cleaner Profile focused on traveler identity and saved places.',
    ],
  };
}

export const ABOUT_COPY = {
  es: {
    name: 'Explora Celendín',
    description:
      'Guía turística móvil diseñada para descubrir cataratas, miradores, patrimonio cultural, atractivos naturales y servicios locales verificados en Celendín, Cajamarca.',
    objective:
      'Facilitar la orientación del visitante y promover un turismo sostenible que conecte a los viajeros con la cultura shilica, artesanos y emprendedores de la provincia.',
    developers: `Desarrollado por ${DEVELOPER_NAME} · Celendín, Cajamarca, Perú · © ${new Date().getFullYear()}.`,
    privacySections: [
      {
        title: '1. Almacenamiento local de preferencias',
        body: 'Tus lugares guardados, tema seleccionado, idioma y configuración de notificaciones se guardan en el almacenamiento local del dispositivo para mantener tu experiencia al reiniciar la aplicación.',
      },
      {
        title: '2. Uso de la ubicación',
        body: 'La app solo solicita acceso a tu ubicación cuando activas explícitamente el permiso mediante los diálogos del sistema operativo. Se utiliza únicamente para orientar lugares cercanos y estimar distancias.',
      },
      {
        title: '3. Notificaciones y permisos',
        body: 'Puedes activar o revocar los permisos de ubicación y notificaciones en cualquier momento desde Configuración o los ajustes del sistema.',
      },
      {
        title: '4. Sin venta ni seguimiento invasivo',
        body: 'Explora Celendín no comercializa datos personales ni comparte información privada con terceros publicitarios.',
      },
    ],
    termsSections: [
      {
        title: '1. Naturaleza informativa',
        body: 'Explora Celendín ofrece información turística, rutas referenciales, horarios de transporte y datos del directorio local con fines de orientación al viajero.',
      },
      {
        title: '2. Responsabilidad en ruta',
        body: 'Las condiciones climáticas, caminos rurales y tarifas locales pueden variar. Recomendamos verificar el estado del tiempo, llevar equipamiento adecuado y respetar las normas locales.',
      },
      {
        title: '3. Servicios de terceros',
        body: 'Las llamadas telefónicas, enlaces a Google Maps y chats de WhatsApp conectan con servicios externos y comercios independientes.',
      },
      {
        title: '4. Uso adecuado',
        body: 'El contenido descriptivo de la aplicación está destinado al uso personal e informativo para promover el turismo responsable en Celendín.',
      },
      {
        title: '5. Imágenes de terceros y derechos de autor',
        body: 'El código y diseño de la aplicación pertenecen a Erick Alexander Atalaya Abanto. Las fotografías referenciales provienen de fuentes públicas de internet y pertenecen a sus respectivos autores. Para atribución o retiro, escribe a aeriatab@gmail.com.',
      },
    ],
  },
  en: {
    name: 'Explora Celendín',
    description:
      'Mobile travel guide designed to discover waterfalls, viewpoints, cultural heritage, natural attractions and verified local services in Celendín, Cajamarca.',
    objective:
      'Help visitors navigate smoothly and promote sustainable tourism that connects travelers with shilico culture, local artisans and entrepreneurs across the province.',
    developers: `Built by ${DEVELOPER_NAME} · Celendín, Cajamarca, Peru · © ${new Date().getFullYear()}.`,
    privacySections: [
      {
        title: '1. Local preference storage',
        body: 'Your saved places, selected theme, language and notification toggles are stored locally on your device so your preferences persist across sessions.',
      },
      {
        title: '2. Location usage',
        body: 'The app only requests location access when you explicitly grant permission through your operating system prompt. It is used solely to highlight nearby spots and estimate distances.',
      },
      {
        title: '3. Notifications & permissions',
        body: 'You can enable or revoke location and notification permissions at any time from Settings or your device system settings.',
      },
      {
        title: '4. No data selling or ad tracking',
        body: 'Explora Celendín does not sell personal data or share private information with third-party advertisers.',
      },
    ],
    termsSections: [
      {
        title: '1. Informational purpose',
        body: 'Explora Celendín provides travel guides, reference routes, transport schedules and local directory listings for visitor orientation.',
      },
      {
        title: '2. Trail & travel safety',
        body: 'Weather conditions, rural trails and local fares may change. Always check live weather, wear appropriate gear and follow local safety recommendations.',
      },
      {
        title: '3. Third-party services',
        body: 'Phone calls, Google Maps links and WhatsApp chats connect directly with external services and independent local businesses.',
      },
      {
        title: '4. Responsible use',
        body: 'App content is provided for personal informational use to encourage respectful, sustainable tourism in Celendín.',
      },
      {
        title: '5. Third-party images & copyright',
        body: 'App code and design belong to Erick Alexander Atalaya Abanto. Reference photos come from public internet sources and belong to their respective authors. For attribution or removal, contact aeriatab@gmail.com.',
      },
    ],
  },
} as const;
