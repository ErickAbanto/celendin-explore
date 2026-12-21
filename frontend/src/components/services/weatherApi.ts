import {
  CELENDIN_WEATHER_URL,
  CELENDIN_WTTR_BACKUP_URL,
} from '../constants/config';
import type { WeatherClassification, WeatherData } from '../types/models';

const DEFAULT_LAT = -6.8659;
const DEFAULT_LNG = -78.1449;

export function buildOpenMeteoUrl(
  latitude: number,
  longitude: number
): string {
  return `https://api.open-meteo.com/v1/forecast?latitude=${latitude.toFixed(
    4
  )}&longitude=${longitude.toFixed(
    4
  )}&models=ecmwf_ifs025&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,showers,weather_code,cloud_cover,wind_speed_10m&hourly=precipitation_probability,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&forecast_days=5&timezone=auto`;
}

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
    time?: string[];
    weather_code?: number[];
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
    date?: string;
    maxtempC?: string;
    mintempC?: string;
  }>;
}

export interface WeatherLocationInput {
  latitude: number;
  longitude: number;
  label?: string;
}

export async function fetchCelendinWeatherData(
  userCoords?: WeatherLocationInput | null
): Promise<Partial<WeatherData> | null> {
  const hasUserCoords =
    Boolean(userCoords) &&
    Number.isFinite(userCoords?.latitude) &&
    Number.isFinite(userCoords?.longitude);
  const lat = hasUserCoords ? userCoords!.latitude : DEFAULT_LAT;
  const lng = hasUserCoords ? userCoords!.longitude : DEFAULT_LNG;
  const weatherUrl = hasUserCoords
    ? buildOpenMeteoUrl(lat, lng)
    : CELENDIN_WEATHER_URL;
  const placeName = hasUserCoords
    ? userCoords?.label || 'Tu ubicación actual'
    : 'Celendín, Cajamarca';

  try {
    const res = await fetch(`${weatherUrl}&_ts=${Date.now()}`, {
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

    const maxArr = data?.daily?.temperature_2m_max || [];
    const minArr = data?.daily?.temperature_2m_min || [];
    const dailyTimes = data?.daily?.time || [];
    const dailyCodes = data?.daily?.weather_code || [];
    const tempMax =
      maxArr.length > 0 ? Math.round(Number(maxArr[0])) : 18;
    const tempMin =
      minArr.length > 0 ? Math.round(Number(minArr[0])) : 7;

    const forecast = dailyTimes.slice(0, 5).map((dateStr, idx) => {
      const dayCode = Number(dailyCodes[idx] ?? cur.weather_code ?? 2);
      const dayClass = classifyCelendinWeather({
        code: dayCode,
        isDay: 1,
        precipitation: 0,
        cloudCover: 50,
        nextHourRainProb: 0,
        nextHourCode: dayCode,
      });
      return {
        date: String(dateStr),
        tempMax: Math.round(Number(maxArr[idx] ?? tempMax)),
        tempMin: Math.round(Number(minArr[idx] ?? tempMin)),
        icon: dayClass.icon,
        iconColor: dayClass.iconColor,
      };
    });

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
      detailEs: hasUserCoords
        ? `${classified.detailEs.replace('en la provincia de Celendín', `en ${placeName}`).replace('en Celendín', `en ${placeName}`)}`
        : classified.detailEs,
      detailEn: hasUserCoords
        ? `${classified.detailEn.replace('in Celendín province', `at ${placeName}`).replace('in Celendín', `at ${placeName}`)}`
        : classified.detailEn,
      icon: classified.icon,
      iconColor: classified.iconColor,
      windspeed: Math.round(Number(cur.wind_speed_10m) || 0),
      updatedAt: nowTime,
      latitude: lat,
      longitude: lng,
      locationLabel: placeName,
      usingUserLocation: hasUserCoords,
      forecast,
    };
  } catch {
    const backupUrl = hasUserCoords
      ? `https://wttr.in/${lat.toFixed(4)},${lng.toFixed(4)}?format=j1`
      : CELENDIN_WTTR_BACKUP_URL;
    const resBackup = await fetch(`${backupUrl}&_ts=${Date.now()}`, {
      cache: 'no-store',
    });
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

    const forecast = (wData?.weather || []).slice(0, 5).map((day) => ({
      date: String(day?.date || ''),
      tempMax: Math.round(Number(day?.maxtempC ?? today?.maxtempC ?? 18)),
      tempMin: Math.round(Number(day?.mintempC ?? today?.mintempC ?? 7)),
      icon: classified.icon,
      iconColor: classified.iconColor,
    }));

    return {
      temp: Math.round(Number(cc.temp_C ?? 14)),
      tempMax: Math.round(Number(today?.maxtempC ?? 18)),
      tempMin: Math.round(Number(today?.mintempC ?? 7)),
      feelsLike: Math.round(Number(cc.FeelsLikeC ?? cc.temp_C ?? 14)),
      humidity: Math.round(Number(cc.humidity ?? 74)),
      cloudCover: cloud,
      desc: classified.desc,
      detailEs: hasUserCoords
        ? `${classified.detailEs.replace('en la provincia de Celendín', `en ${placeName}`).replace('en Celendín', `en ${placeName}`)}`
        : classified.detailEs,
      detailEn: hasUserCoords
        ? `${classified.detailEn.replace('in Celendín province', `at ${placeName}`).replace('in Celendín', `at ${placeName}`)}`
        : classified.detailEn,
      icon: classified.icon,
      iconColor: classified.iconColor,
      windspeed: Math.round(Number(cc.windspeedKmph ?? 11)),
      updatedAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      latitude: lat,
      longitude: lng,
      locationLabel: placeName,
      usingUserLocation: hasUserCoords,
      forecast,
    };
  }
}
