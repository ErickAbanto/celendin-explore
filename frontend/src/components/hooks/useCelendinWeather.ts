import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import {
  DEFAULT_CELENDIN_WEATHER,
  fetchCelendinWeatherData,
} from '../services/weatherApi';
import { getCurrentUserCoordinates } from '../native/platformPermissions';
import type { WeatherData } from '../types/models';

export function useCelendinWeather(
  intervalMs = 60000,
  locationSyncKey?: unknown
): {
  liveWeather: WeatherData;
  refreshWeather: () => Promise<void>;
} {
  const [liveWeather, setLiveWeather] = useState<WeatherData>(
    DEFAULT_CELENDIN_WEATHER
  );

  const refreshWeather = useCallback(async () => {
    try {
      const userCoords = await getCurrentUserCoordinates(true);
      const next = await fetchCelendinWeatherData(userCoords);
      if (next) {
        setLiveWeather((prev) => ({ ...prev, ...next }));
      }
    } catch {
      // Conserva lectura actual
    }
  }, []);

  useEffect(() => {
    void refreshWeather();
    const timer = setInterval(() => {
      void refreshWeather();
    }, intervalMs);
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void refreshWeather();
      }
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [refreshWeather, intervalMs, locationSyncKey]);

  return { liveWeather, refreshWeather };
}
