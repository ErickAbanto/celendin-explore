import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  DEFAULT_CELENDIN_WEATHER,
  fetchCelendinWeatherData,
} from '../services/weatherApi';
import { getCurrentUserCoordinates } from '../native/platformPermissions';
import type { WeatherData } from '../types/models';

const WEATHER_CACHE_KEY = '@celendin_explore_last_weather_v1';

export function useCelendinWeather(
  intervalMs = 60000,
  locationSyncKey?: unknown
): {
  liveWeather: WeatherData;
  refreshWeather: (promptForLocation?: boolean) => Promise<void>;
} {
  const [liveWeather, setLiveWeather] = useState<WeatherData>({
    ...DEFAULT_CELENDIN_WEATHER,
    isPending: true,
  });

  const usingUserLocationRef = useRef(false);

  const refreshWeather = useCallback(async (promptForLocation = false) => {
    try {
      const userCoords = await getCurrentUserCoordinates(
        true,
        promptForLocation
      );
      usingUserLocationRef.current = Boolean(userCoords);
      const next = await fetchCelendinWeatherData(userCoords);
      if (next) {
        setLiveWeather((prev) => {
          const merged: WeatherData = { ...prev, ...next, isPending: false };
          void AsyncStorage.setItem(
            WEATHER_CACHE_KEY,
            JSON.stringify(merged)
          ).catch(() => undefined);
          return merged;
        });
      } else {
        setLiveWeather((prev) =>
          prev.isPending ? { ...prev, isPending: false } : prev
        );
      }
    } catch {
      setLiveWeather((prev) =>
        prev.isPending ? { ...prev, isPending: false } : prev
      );
    }
  }, []);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(WEATHER_CACHE_KEY)
      .then((raw) => {
        if (!active || !raw) return;
        const cached = JSON.parse(raw) as Partial<WeatherData> | null;
        if (cached && typeof cached.temp === 'number') {
          setLiveWeather((prev) =>
            prev.isPending ? { ...prev, ...cached, isPending: false } : prev
          );
        }
      })
      .catch(() => undefined);

    void refreshWeather(true);
    const timer = setInterval(() => {
      void refreshWeather(false);
    }, intervalMs);
    const locationWatchTimer = setInterval(() => {
      if (usingUserLocationRef.current) return;
      void getCurrentUserCoordinates(false, false).then((coords) => {
        if (active && coords && !usingUserLocationRef.current) {
          void refreshWeather(false);
        }
      });
    }, 4000);
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void refreshWeather(false);
      }
    });
    return () => {
      active = false;
      clearInterval(timer);
      clearInterval(locationWatchTimer);
      sub.remove();
    };
  }, [refreshWeather, intervalMs, locationSyncKey]);

  return { liveWeather, refreshWeather };
}
