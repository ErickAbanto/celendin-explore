import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_CELENDIN_WEATHER,
  fetchCelendinWeatherData,
} from '../services/weatherApi';
import type { WeatherData } from '../types/models';

export function useCelendinWeather(intervalMs = 180000): {
  liveWeather: WeatherData;
  refreshWeather: () => Promise<void>;
} {
  const [liveWeather, setLiveWeather] = useState<WeatherData>(
    DEFAULT_CELENDIN_WEATHER
  );

  const refreshWeather = useCallback(async () => {
    try {
      const next = await fetchCelendinWeatherData();
      if (next) {
        setLiveWeather((prev) => ({ ...prev, ...next }));
      }
    } catch {
      // Conserva lectura actual de Celendín
    }
  }, []);

  useEffect(() => {
    void refreshWeather();
    const timer = setInterval(() => {
      void refreshWeather();
    }, intervalMs);
    return () => clearInterval(timer);
  }, [refreshWeather, intervalMs]);

  return { liveWeather, refreshWeather };
}
