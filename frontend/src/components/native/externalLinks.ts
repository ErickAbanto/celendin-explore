import { Alert, Linking, Share } from 'react-native';

export interface MapsLocationTarget {
  nombre?: string;
  mapsQuery?: string;
  lat?: number | null;
  lng?: number | null;
}

export function openGoogleMapsLocation(item?: MapsLocationTarget | null): void {
  if (!item) return;
  const query =
    item.lat && item.lng
      ? `${item.lat},${item.lng}`
      : encodeURIComponent(
          item.mapsQuery || `${item.nombre || 'Celendín'}, Celendín, Cajamarca, Perú`
        );
  void Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${query}`);
}

export function openGoogleMapsRoute(item?: MapsLocationTarget | null): void {
  if (!item) return;
  const dest =
    item.lat && item.lng
      ? `${item.lat},${item.lng}`
      : encodeURIComponent(
          item.mapsQuery || `${item.nombre || 'Celendín'}, Celendín, Cajamarca, Perú`
        );
  void Linking.openURL(
    `https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=driving`
  );
}

export function openGoogleMapsArea(
  latitude: number,
  longitude: number,
  zoom = 12
): void {
  const latStr = latitude.toFixed(5);
  const lngStr = longitude.toFixed(5);
  void Linking.openURL(
    `https://www.google.com/maps/@${latStr},${lngStr},${zoom}z`
  );
}

export async function callPhoneNumber(
  phone: string,
  fallbackTitle: string,
  fallbackMessage: string
): Promise<void> {
  try {
    await Linking.openURL(`tel:${phone}`);
  } catch {
    Alert.alert(fallbackTitle, fallbackMessage);
  }
}

export async function openWhatsAppChat(
  whatsapp: string,
  message?: string
): Promise<void> {
  const encoded = encodeURIComponent(message || '');
  try {
    await Linking.openURL(`https://wa.me/${whatsapp}?text=${encoded}`);
  } catch {
    Alert.alert('WhatsApp', `+${whatsapp}`);
  }
}

export async function sharePlaceInfo(
  place?: { nombre: string; ubicacion?: string } | null
): Promise<void> {
  if (!place) return;
  try {
    await Share.share({
      message: `${place.nombre} — ${place.ubicacion || 'Celendín, Cajamarca'}.`,
    });
  } catch {
    // Cancelado por el usuario
  }
}
