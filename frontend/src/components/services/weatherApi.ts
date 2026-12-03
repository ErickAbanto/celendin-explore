import {
  CELENDIN_WEATHER_URL,
  CELENDIN_WTTR_BACKUP_URL,
} from '../constants/config';
import type { WeatherClassification, WeatherData } from '../types/models';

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
    ((code >= 51 && code <= 57) && cloudCover >= 75 && precipitation >= 0.2) ||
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
      desc: 'Parcialmente nublado',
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

interface OpenMeteoResponse {
  current?: {
    time?: string;
    temperature_2m?: number;
    apparent_temperature?: number;
    relative_humidity_2m?: number;
    is_day?: number;
    precipitation?: number;
    rain?: number;
    showers?: number;
    weather_code?: number;
    cloud_cover?: number;
    wind_speed_10m?: number;
  };
  hourly?: {
    time?: string[];
    precipitation_probability?: number[];
    weather_code?: number[];
  };
  daily?: {
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
  };
}

interface WttrResponse {
  current_condition?: Array<{
    cloudcover?: string;
    precipMM?: string;
    temp_C?: string;
    FeelsLikeC?: string;
    humidity?: string;
    windspeedKmph?: string;
  }>;
  weather?: Array<{
    maxtempC?: string;
    mintempC?: string;
  }>;
}

export async function fetchCelendinWeatherData(): Promise<
  Partial<WeatherData> | null
> {
  try {
    const res = await fetch(`${CELENDIN_WEATHER_URL}&_ts=${Date.now()}`, {
      cache: 'no-store',
    });
    const data = (await res.json()) as OpenMeteoResponse;
    const cur = data?.current;
    if (!cur) throw new Error('Sin datos ECMWF');

    const currentHourIso = String(cur.time || '').slice(0, 13);
    const hourlyTimes = data?.hourly?.time || [];
    const hourlyProbs = data?.hourly?.precipitation_probability || [];
    const hourlyCodes = data?.hourly?.weather_code || [];
    let hIdx = hourlyTimes.findIndex((t) =>
      String(t).startsWith(currentHourIso)
    );
    if (hIdx < 0) hIdx = new Date().getHours();

    const nextHourRainProb = Math.max(
      Number(hourlyProbs[hIdx] || 0),
      Number(hourlyProbs[hIdx + 1] || 0)
    );
    const nextHourCode = Number(hourlyCodes[hIdx + 1] ?? cur.weather_code ?? 0);

    const classified = classifyCelendinWeather({
      code: Number(cur.weather_code ?? 2),
      isDay: Number(cur.is_day ?? 1),
      precipitation:
        Number(cur.precipitation || 0) +
        Number(cur.rain || 0) +
        Number(cur.showers || 0),
      cloudCover: Number(cur.cloud_cover ?? 60),
      nextHourRainProb,
      nextHourCode,
    });

    const maxArr = data?.daily?.temperature_2m_max;
    const minArr = data?.daily?.temperature_2m_min;
    const tempMax =
      Array.isArray(maxArr) && maxArr.length > 0
        ? Math.round(Number(maxArr[0]))
        : 18;
    const tempMin =
      Array.isArray(minArr) && minArr.length > 0
        ? Math.round(Number(minArr[0]))
        : 7;

    const nowTime = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    return {
      temp: Math.round(Number(cur.temperature_2m ?? 14)),
      tempMax,
      tempMin,
      feelsLike: Math.round(
        Number(cur.apparent_temperature ?? cur.temperature_2m ?? 14)
      ),
      humidity: Math.round(Number(cur.relative_humidity_2m ?? 74)),
      cloudCover: Math.round(Number(cur.cloud_cover ?? 60)),
      precipitation: Number(cur.precipitation || 0),
      rainProb: Math.round(nextHourRainProb),
      desc: classified.desc,
      detailEs: classified.detailEs,
      detailEn: classified.detailEn,
      icon: classified.icon,
      iconColor: classified.iconColor,
      windspeed: Math.round(Number(cur.wind_speed_10m) || 0),
      updatedAt: nowTime,
    };
  } catch {
    const resBackup = await fetch(
      `${CELENDIN_WTTR_BACKUP_URL}&_ts=${Date.now()}`,
      { cache: 'no-store' }
    );
    const wData = (await resBackup.json()) as WttrResponse;
    const cc = wData?.current_condition?.[0];
    const today = wData?.weather?.[0];
    if (!cc) return null;

    const cloud = Number(cc.cloudcover || 60);
    const precip = Number(cc.precipMM || 0);
    const classified = classifyCelendinWeather({
      code: precip > 0.1 ? 61 : cloud >= 25 ? 2 : 0,
      isDay: 1,
      precipitation: precip,
      cloudCover: cloud,
      nextHourRainProb: precip > 0 ? 75 : 20,
      nextHourCode: 2,
    });

    return {
      temp: Math.round(Number(cc.temp_C ?? 14)),
      tempMax: Math.round(Number(today?.maxtempC ?? 18)),
      tempMin: Math.round(Number(today?.mintempC ?? 7)),
      feelsLike: Math.round(Number(cc.FeelsLikeC ?? cc.temp_C ?? 14)),
      humidity: Math.round(Number(cc.humidity ?? 74)),
      cloudCover: cloud,
      desc: classified.desc,
      detailEs: classified.detailEs,
      detailEn: classified.detailEn,
      icon: classified.icon,
      iconColor: classified.iconColor,
      windspeed: Math.round(Number(cc.windspeedKmph ?? 11)),
      updatedAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
  }
}
