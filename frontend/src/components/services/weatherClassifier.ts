import type { WeatherClassification, WeatherData } from '../types/models';

export const DEFAULT_LAT = -6.8659;
export const DEFAULT_LNG = -78.1449;

export const DEFAULT_CELENDIN_WEATHER: WeatherData = {
  temp: 14,
  tempMax: 18,
  tempMin: 7,
  feelsLike: 14,
  humidity: 74,
  cloudCover: 65,
  precipitation: 0,
  rainProb: 20,
  desc: 'Nublado',
  detailEs: 'Cielo nublado sobre la provincia de Celendín (2,625 m s.n.m.)',
  detailEn: 'Cloudy sky over Celendín province (2,625 m a.s.l.)',
  icon: 'cloud',
  iconColor: '#E2E8F0',
  windspeed: 11,
  updatedAt: 'En vivo',
  latitude: DEFAULT_LAT,
  longitude: DEFAULT_LNG,
  locationLabel: 'Celendín, Cajamarca',
  usingUserLocation: false,
};

export interface ClassifyWeatherInput {
  code: number;
  isDay?: number;
  precipitation?: number;
  cloudCover?: number;
  nextHourRainProb?: number;
  nextHourCode?: number;
}

export function classifyCelendinWeather({
  code,
  isDay = 1,
  precipitation = 0,
  cloudCover = 0,
}: ClassifyWeatherInput): WeatherClassification {
  if (code >= 95) {
    return {
      desc: 'Descargas eléctricas',
      detailEs:
        'Tormenta activa con actividad eléctrica en la provincia de Celendín',
      detailEn: 'Active thunderstorm with lightning in Celendín province',
      icon: 'thunderstorm',
      iconColor: '#F59E0B',
    };
  }
  if (
    (code >= 61 && code <= 67) ||
    (code >= 80 && code <= 86) ||
    precipitation >= 0.5
  ) {
    return {
      desc: 'Lloviendo',
      detailEs: 'Lluvia registrada actualmente en Celendín',
      detailEn: 'Rain currently recorded in Celendín',
      icon: 'rainy',
      iconColor: '#38BDF8',
    };
  }
  if (
    (code >= 51 && code <= 57 && cloudCover >= 75 && precipitation >= 0.2) ||
    precipitation >= 0.25
  ) {
    return {
      desc: 'Llovizna',
      detailEs: 'Llovizna ligera registrada actualmente en Celendín',
      detailEn: 'Light drizzle currently recorded in Celendín',
      icon: 'rainy-outline',
      iconColor: '#60A5FA',
    };
  }
  if (code === 45 || code === 48) {
    return {
      desc: 'Neblina',
      detailEs: 'Neblina o bancos de niebla en la provincia de Celendín',
      detailEn: 'Fog or mist in Celendín province',
      icon: 'cloud-outline',
      iconColor: '#CBD5E1',
    };
  }
  if (code === 3 || (code === 2 && cloudCover >= 75)) {
    return {
      desc: 'Nublado',
      detailEs: `Cielo cubierto sobre la provincia de Celendín (${cloudCover}% nubosidad)`,
      detailEn: `Overcast sky over Celendín province (${cloudCover}% cloud cover)`,
      icon: 'cloud',
      iconColor: '#E2E8F0',
    };
  }
  if (code === 1 || code === 2 || cloudCover >= 25) {
    return {
      desc: 'Parcial/Nublado',
      detailEs: `Cielo parcialmente nublado en Celendín (${cloudCover}% nubosidad)`,
      detailEn: `Partly cloudy sky in Celendín (${cloudCover}% cloud cover)`,
      icon: isDay === 0 ? 'cloudy-night' : 'partly-sunny',
      iconColor: '#FBBF24',
    };
  }
  return {
    desc: isDay === 0 ? 'Despejado' : 'Soleado',
    detailEs:
      isDay === 0
        ? 'Cielo despejado actualmente en la provincia de Celendín'
        : 'Cielo despejado y soleado actualmente en Celendín',
    detailEn:
      isDay === 0
        ? 'Clear sky currently in Celendín province'
        : 'Clear and sunny sky currently in Celendín',
    icon: isDay === 0 ? 'moon' : 'sunny',
    iconColor: '#FBBF24',
  };
}

export function localizeWeatherDetails(
  classified: WeatherClassification,
  hasUserCoords: boolean,
  placeName: string
): { detailEs: string; detailEn: string } {
  if (!hasUserCoords) {
    return { detailEs: classified.detailEs, detailEn: classified.detailEn };
  }
  return {
    detailEs: classified.detailEs
      .replace('en la provincia de Celendín', `en ${placeName}`)
      .replace('en Celendín', `en ${placeName}`),
    detailEn: classified.detailEn
      .replace('in Celendín province', `at ${placeName}`)
      .replace('in Celendín', `at ${placeName}`),
  };
}
