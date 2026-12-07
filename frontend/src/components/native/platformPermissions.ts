import { Linking, PermissionsAndroid, Platform } from 'react-native';
import * as Location from 'expo-location';
import type { PlatformPermissionStatus } from '../types/models';

const ANDROID_POST_NOTIFICATIONS =
  'android.permission.POST_NOTIFICATIONS' as const;

export interface UserCoordinatesResult {
  latitude: number;
  longitude: number;
  accuracy?: number | null;
  label?: string;
}

export async function checkLocationPermission(): Promise<PlatformPermissionStatus> {
  if (Platform.OS === 'web' && typeof navigator !== 'undefined') {
    if (!('geolocation' in navigator)) {
      return 'unavailable';
    }
    try {
      if (navigator.permissions?.query) {
        const result = await navigator.permissions.query({
          name: 'geolocation',
        });
        if (result.state === 'granted') return 'granted';
        if (result.state === 'denied') return 'denied';
        return 'prompt';
      }
    } catch {
      // Fallback to expo-location check
    }
  }

  try {
    const res = await Location.getForegroundPermissionsAsync();
    if (res.granted || res.status === Location.PermissionStatus.GRANTED) {
      return 'granted';
    }
    if (res.status === Location.PermissionStatus.DENIED) {
      return res.canAskAgain ? 'prompt' : 'denied';
    }
    return 'prompt';
  } catch {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
        );
        return granted ? 'granted' : 'denied';
      } catch {
        return 'unavailable';
      }
    }
    return 'unavailable';
  }
}

export async function requestLocationPermission(
  _isEn: boolean
): Promise<{
  status: PlatformPermissionStatus;
  needsSystemSettings: boolean;
}> {
  if (Platform.OS === 'web' && typeof navigator !== 'undefined') {
    if (!('geolocation' in navigator)) {
      return { status: 'unavailable', needsSystemSettings: false };
    }
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        () => resolve({ status: 'granted', needsSystemSettings: false }),
        (err) => {
          const denied = err?.code === 1;
          resolve({
            status: denied ? 'denied' : 'prompt',
            needsSystemSettings: denied,
          });
        },
        { timeout: 10000, maximumAge: 60000 }
      );
    });
  }

  try {
    const current = await Location.getForegroundPermissionsAsync();
    if (current.granted) {
      return { status: 'granted', needsSystemSettings: false };
    }
    if (
      !current.canAskAgain &&
      current.status === Location.PermissionStatus.DENIED
    ) {
      return { status: 'denied', needsSystemSettings: true };
    }

    const res = await Location.requestForegroundPermissionsAsync();
    if (res.granted || res.status === Location.PermissionStatus.GRANTED) {
      return { status: 'granted', needsSystemSettings: false };
    }
    return {
      status: 'denied',
      needsSystemSettings: !res.canAskAgain,
    };
  } catch {
    return { status: 'unavailable', needsSystemSettings: false };
  }
}

export async function getCurrentUserCoordinates(
  resolvePlaceName = true
): Promise<UserCoordinatesResult | null> {
  const status = await checkLocationPermission();
  if (status !== 'granted') return null;

  if (Platform.OS === 'web' && typeof navigator !== 'undefined') {
    if (!('geolocation' in navigator)) return null;
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
          });
        },
        () => resolve(null),
        { enableHighAccuracy: false, timeout: 8000, maximumAge: 120000 }
      );
    });
  }

  try {
    const servicesEnabled = await Location.hasServicesEnabledAsync();
    if (!servicesEnabled) return null;

    let coordsObj = await Location.getLastKnownPositionAsync({
      maxAge: 180000,
      requiredAccuracy: 1500,
    });
    if (!coordsObj) {
      coordsObj = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
    }
    if (!coordsObj?.coords) return null;

    const { latitude, longitude, accuracy } = coordsObj.coords;
    let label: string | undefined;

    if (resolvePlaceName) {
      try {
        const places = await Location.reverseGeocodeAsync({
          latitude,
          longitude,
        });
        const first = places?.[0];
        if (first) {
          const district =
            first.district || first.city || first.subregion || first.region;
          const region = first.region || first.country;
          if (district && region && district !== region) {
            label = `${district}, ${region}`;
          } else if (district || region) {
            label = String(district || region);
          }
        }
      } catch {
        // Sin conexión o geocodificación no disponible
      }
    }

    return { latitude, longitude, accuracy, label };
  } catch {
    return null;
  }
}

export async function checkNotificationPermission(): Promise<PlatformPermissionStatus> {
  if (Platform.OS === 'android') {
    const apiLevel =
      typeof Platform.Version === 'number'
        ? Platform.Version
        : Number(Platform.Version) || 0;
    if (apiLevel < 33) {
      return 'system_settings';
    }
    try {
      const granted = await PermissionsAndroid.check(
        ANDROID_POST_NOTIFICATIONS as never
      );
      return granted ? 'granted' : 'denied';
    } catch {
      return 'system_settings';
    }
  }

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    if (!('Notification' in window)) {
      return 'unavailable';
    }
    if (Notification.permission === 'granted') return 'granted';
    if (Notification.permission === 'denied') return 'denied';
    return 'prompt';
  }

  if (Platform.OS === 'ios') {
    return 'system_settings';
  }

  return 'unavailable';
}

export async function requestNotificationPermission(
  isEn: boolean
): Promise<{
  status: PlatformPermissionStatus;
  needsSystemSettings: boolean;
}> {
  if (Platform.OS === 'android') {
    const apiLevel =
      typeof Platform.Version === 'number'
        ? Platform.Version
        : Number(Platform.Version) || 0;
    if (apiLevel < 33) {
      await openSystemPermissionSettings();
      return { status: 'system_settings', needsSystemSettings: true };
    }
    try {
      const alreadyGranted = await PermissionsAndroid.check(
        ANDROID_POST_NOTIFICATIONS as never
      );
      if (alreadyGranted) {
        await openSystemPermissionSettings();
        return { status: 'granted', needsSystemSettings: false };
      }

      const result = await PermissionsAndroid.request(
        ANDROID_POST_NOTIFICATIONS as never,
        {
          title: isEn
            ? 'Notification Permission'
            : 'Permiso de notificaciones',
          message: isEn
            ? 'Receive alerts about new tourist places, cultural events and travel tips in Celendín.'
            : 'Recibe avisos sobre nuevos lugares turísticos, eventos culturales y recomendaciones en Celendín.',
          buttonPositive: isEn ? 'Allow' : 'Permitir',
          buttonNegative: isEn ? 'Deny' : 'No permitir',
        }
      );

      if (result === PermissionsAndroid.RESULTS.GRANTED) {
        return { status: 'granted', needsSystemSettings: false };
      }
      return {
        status: 'denied',
        needsSystemSettings:
          result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN,
      };
    } catch {
      await openSystemPermissionSettings();
      return { status: 'system_settings', needsSystemSettings: true };
    }
  }

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    if (!('Notification' in window)) {
      return { status: 'unavailable', needsSystemSettings: false };
    }
    try {
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        return { status: 'granted', needsSystemSettings: false };
      }
      if (perm === 'denied') {
        return { status: 'denied', needsSystemSettings: true };
      }
      return { status: 'prompt', needsSystemSettings: false };
    } catch {
      return { status: 'unavailable', needsSystemSettings: false };
    }
  }

  if (Platform.OS === 'ios') {
    await openSystemPermissionSettings();
    return { status: 'system_settings', needsSystemSettings: true };
  }

  return { status: 'unavailable', needsSystemSettings: false };
}

export async function openSystemPermissionSettings(): Promise<boolean> {
  try {
    await Linking.openSettings();
    return true;
  } catch {
    return false;
  }
}
