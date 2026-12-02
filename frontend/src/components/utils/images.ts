import type { ImageURISource } from 'react-native';
import type { PlaceDTO } from '../types/models';
import { API_URL } from '../constants/config';

export type StarIconName = 'star' | 'star-half' | 'star-outline';

export function getImageUrl(imagenPathOrUrl?: string | null): string {
  if (!imagenPathOrUrl || typeof imagenPathOrUrl !== 'string') return '';
  const trimmed = imagenPathOrUrl.trim();
  if (!trimmed || trimmed.startsWith('/images/')) return '';
  if (
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('file://') ||
    trimmed.startsWith('content://') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }
  if (trimmed.startsWith('http://celendin-explore.onrender.com')) {
    if (trimmed.includes('/images/')) return '';
    return trimmed.replace('http://', 'https://');
  }
  if (trimmed.startsWith('https://celendin-explore.onrender.com/images/')) {
    return '';
  }
  if (trimmed.startsWith('http')) return trimmed;
  return `${API_URL}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
}

export function getPlaceImageSource(
  itemOrPath?: string | { imagen?: string } | null
): ImageURISource | null {
  const path =
    typeof itemOrPath === 'string' ? itemOrPath : itemOrPath?.imagen;

  if (!path || typeof path !== 'string') return null;
  const trimmed = path.trim();
  if (!trimmed || trimmed.startsWith('/images/')) {
    return null;
  }
  if (
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('file://') ||
    trimmed.startsWith('content://') ||
    trimmed.startsWith('blob:')
  ) {
    return { uri: trimmed };
  }
  const remoteUri = getImageUrl(trimmed);
  return remoteUri ? { uri: remoteUri } : null;
}

export function getStarIconNames(
  ratingValue?: string | number | null
): StarIconName[] {
  const num = Math.max(0, Math.min(5, Number(ratingValue) || 0));
  return [1, 2, 3, 4, 5].map((star) => {
    if (num >= star) return 'star';
    if (num >= star - 0.5) return 'star-half';
    return 'star-outline';
  });
}

export function mergeWithCatalog(
  remotePlaces: PlaceDTO[],
  currentPlaces: PlaceDTO[] = []
): PlaceDTO[] {
  if (!Array.isArray(remotePlaces)) {
    return Array.isArray(currentPlaces) ? currentPlaces : [];
  }

  return remotePlaces
    .filter((r): r is PlaceDTO => Boolean(r && r.nombre))
    .map((r) => {
      const id = r.id || r._id || '';
      const cleanImagen =
        typeof r.imagen === 'string' && !r.imagen.startsWith('/images/')
          ? r.imagen
          : '';
      const rawExp: unknown = r.esExperienciaHoy;
      return {
        ...r,
        id,
        imagen: cleanImagen,
        imagenUrl: cleanImagen ? r.imagenUrl : '',
        mapEmbedUrl: r.mapEmbedUrl || '',
        esExperienciaHoy: rawExp === true || rawExp === 'true',
        rating: r.rating ?? '0.0',
        ratingSum: typeof r.ratingSum === 'number' ? r.ratingSum : 0,
        resenasCount: typeof r.resenasCount === 'number' ? r.resenasCount : 0,
        resenas: Array.isArray(r.resenas) ? r.resenas : [],
        tips: {
          llevar: 'Calzado cómodo, agua y cámara.',
          mejorHorario: r.horario || '8:00 am – 5:00 pm',
          dificultad: 'Fácil – Moderada',
          ...(r.tips || {}),
        },
      };
    });
}

export function normalizePlace(remote: PlaceDTO): PlaceDTO {
  return mergeWithCatalog([remote])[0];
}
