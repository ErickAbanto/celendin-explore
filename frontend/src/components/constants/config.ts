import { Platform } from 'react-native';
import Constants from 'expo-constants';

const RENDER_URL = 'https://celendin-explore.onrender.com';

function resolveApiUrl(): string {
   const configured =
    (process.env.EXPO_PUBLIC_API_URL || RENDER_URL).trim() || RENDER_URL;
  const isLocalConfigured =
    /^https?:\/\/(localhost|127\.0\.0\.1|\d+\.\d+\.\d+\.\d+)(:\d+)?$/i.test(
      configured
    );

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const host = window.location.hostname;
    // En navegador local, alinea el hostname para que las cookies HttpOnly SameSite=Lax sean same-site
    if (
      isLocalConfigured &&
      (host === 'localhost' ||
        host === '127.0.0.1' ||
        /^\d+\.\d+\.\d+\.\d+$/.test(host))
    ) {
      return `http://${host}:3000`;
    }
  }

  // En Expo Go (Android/iOS), usa automáticamente la IP actual de Metro si está en modo local
  if (Platform.OS !== 'web' && isLocalConfigured) {
    const hostUri = Constants.expoConfig?.hostUri;
    const metroHost = hostUri ? hostUri.split(':')[0]?.trim() : '';
    if (metroHost && /^\d+\.\d+\.\d+\.\d+$/.test(metroHost)) {
      return `http://${metroHost}:3000`;
    }
  }

  return configured;
}

export const API_URL: string = resolveApiUrl();

export const DEVICE_ID = 'explorador-shilico';
export const MAX_REVIEWS_PER_ITEM = 20;

export const CELENDIN_WEATHER_URL =
  'https://api.open-meteo.com/v1/forecast?latitude=-6.8659&longitude=-78.1449&elevation=2625&models=ecmwf_ifs025&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,showers,weather_code,cloud_cover,wind_speed_10m&hourly=precipitation_probability,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&forecast_days=5&timezone=America%2FLima';

export const CELENDIN_WTTR_BACKUP_URL = 'https://wttr.in/Celendin,Peru?format=j1';
