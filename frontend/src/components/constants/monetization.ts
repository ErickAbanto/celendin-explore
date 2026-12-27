export interface SponsorOffer {
  badgeEs: string;
  badgeEn: string;
  titleEs: string;
  titleEn: string;
  subtitleEs: string;
  subtitleEn: string;
  whatsappPhone: string;
}

/**
 * Configuración centralizada de monetización para Celendín Explore.
 * Activa cada interruptor cuando decidas habilitar anuncios, auspicios o planes.
 */
export const MONETIZATION_CONFIG = {
  // 1. Prioriza negocios con plan destacado arriba en el Directorio
  prioritizeFeaturedDirectory: true,

  // 2. Banner de auspicio / alianza comercial (activar en true cuando tengas un auspiciador)
  enableSponsorBanner: false,

  // 3. Espacio reservado para Google AdMob (activar en true al integrar el SDK en development/production build)
  enableAdMobSlot: false,

  // 4. Opción futura de suscripción / pase sin anuncios (Google Play Billing)
  enablePremiumUpgrade: false,

  // Identificador en mensajes de WhatsApp para medir clientes referidos
  referralSourceName: 'Celendín Explore',

  // IDs de AdMob (reemplazar con los reales de tu cuenta Google AdMob)
  adMobBannerIds: {
    android: 'ca-app-pub-3940256099942544/6300978111',
    ios: 'ca-app-pub-3940256099942544/2934735716',
  },

  // Oferta configurable de auspicio local
  sponsorOffer: {
    badgeEs: 'ESPACIO AUSPICIADO',
    badgeEn: 'SPONSORED',
    titleEs: 'Destaca tu negocio en Celendín Explore',
    titleEn: 'Feature your business on Celendín Explore',
    subtitleEs: 'Llega a turistas y visitantes en el directorio y rutas.',
    subtitleEn: 'Reach travelers and visitors across directory and routes.',
    whatsappPhone: '51976579996',
  } satisfies SponsorOffer,
} as const;
