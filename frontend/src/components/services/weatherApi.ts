import {
  CELENDIN_WEATHER_URL,
  CELENDIN_WTTR_BACKUP_URL,
} from '../constants/config';
import type { WeatherData } from '../types/models';
import {
  classifyCelendinWeather,
  DEFAULT_CELENDIN_WEATHER,
  DEFAULT_LAT,
  DEFAULT_LNG,
  localizeWeatherDetails,
} from './weatherClassifier';

export { classifyCelendinWeather, DEFAULT_CELENDIN_WEATHER };

export function buildOpenMeteoUrl(latitude: number, longitude: number): string {
  return `https://api.open-meteo.com/v1/forecast?latitude=${latitude.toFixed(
    4
  )}&longitude=${longitude.toFixed(
    4
  )}&models=ecmwf_ifs025&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,showers,weather_code,cloud_cover,wind_speed_10m&hourly=precipitation_probability,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&forecast_days=5&timezone=auto`;
}

interface OpenMeteoResponse {
  current?: Record<string, number | string | undefined>;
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
  current_condition?: Array<Record<string, string | undefined>>;
  weather?: Array<{ date?: string; maxtempC?: string; mintempC?: string }>;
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
  const placeName = hasUserCoords
    ? userCoords?.label || 'Tu ubicación actual'
    : 'Celendín, Cajamarca';

  try {
    const weatherUrl = hasUserCoords
      ? buildOpenMeteoUrl(lat, lng)
      : CELENDIN_WEATHER_URL;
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
    let hIdx = hourlyTimes.findIndex((t) => String(t).startsWith(currentHourIso));
    if (hIdx < 0) hIdx = new Date().getHours();

    const nextHourRainProb = Math.max(
      Number(hourlyProbs[hIdx] || 0),
      Number(hourlyProbs[hIdx + 1] || 0)
    );
    const classified = classifyCelendinWeather({
      code: Number(cur.weather_code ?? 2),
      isDay: Number(cur.is_day ?? 1),
      precipitation:
        Number(cur.precipitation || 0) +
        Number(cur.rain || 0) +
        Number(cur.showers || 0),
      cloudCover: Number(cur.cloud_cover ?? 60),
      nextHourRainProb,
      nextHourCode: Number(hourlyCodes[hIdx + 1] ?? cur.weather_code ?? 0),
    });

    const maxArr = data?.daily?.temperature_2m_max || [];
    const minArr = data?.daily?.temperature_2m_min || [];
    const dailyTimes = data?.daily?.time || [];
    const dailyCodes = data?.daily?.weather_code || [];
    const tempMax = maxArr.length > 0 ? Math.round(Number(maxArr[0])) : 18;
    const tempMin = minArr.length > 0 ? Math.round(Number(minArr[0])) : 7;

    const forecast = dailyTimes.slice(0, 5).map((dateStr, idx) => {
      const dayClass = classifyCelendinWeather({
        code: Number(dailyCodes[idx] ?? cur.weather_code ?? 2),
        isDay: 1,
      });
      return {
        date: String(dateStr),
        tempMax: Math.round(Number(maxArr[idx] ?? tempMax)),
        tempMin: Math.round(Number(minArr[idx] ?? tempMin)),
        icon: dayClass.icon,
        iconColor: dayClass.iconColor,
      };
    });

    return {
      ...classified,
      ...localizeWeatherDetails(classified, hasUserCoords, placeName),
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
      windspeed: Math.round(Number(cur.wind_speed_10m) || 0),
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
    });

    return {
      ...classified,
      ...localizeWeatherDetails(classified, hasUserCoords, placeName),
      temp: Math.round(Number(cc.temp_C ?? 14)),
      tempMax: Math.round(Number(today?.maxtempC ?? 18)),
      tempMin: Math.round(Number(today?.mintempC ?? 7)),
      feelsLike: Math.round(Number(cc.FeelsLikeC ?? cc.temp_C ?? 14)),
      humidity: Math.round(Number(cc.humidity ?? 74)),
      cloudCover: cloud,
      windspeed: Math.round(Number(cc.windspeedKmph ?? 11)),
      updatedAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      latitude: lat,
      longitude: lng,
      locationLabel: placeName,
      usingUserLocation: hasUserCoords,
      forecast: (wData?.weather || []).slice(0, 5).map((day) => ({
        date: String(day?.date || ''),
        tempMax: Math.round(Number(day?.maxtempC ?? today?.maxtempC ?? 18)),
        tempMin: Math.round(Number(day?.mintempC ?? today?.mintempC ?? 7)),
        icon: classified.icon,
        iconColor: classified.iconColor,
      })),
    };
  }
}
