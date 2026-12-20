import {
  CELENDIN_CENTER,
  haversineDistanceKm,
  type GeoPoint,
} from './geoCoords';

export async function fetchElevationMeters(
  latitude: number,
  longitude: number
): Promise<number | null> {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(
      `https://api.open-meteo.com/v1/elevation?latitude=${latitude.toFixed(5)}&longitude=${longitude.toFixed(5)}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as { elevation?: number[] };
      const elev = data?.elevation?.[0];
      if (typeof elev === 'number' && Number.isFinite(elev)) {
        return Math.round(elev);
      }
    }
  } catch {
    // Fallback
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(
      `https://api.open-elevation.com/api/v1/lookup?locations=${latitude.toFixed(5)},${longitude.toFixed(5)}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as {
        results?: Array<{ elevation?: number }>;
      };
      const elev = data?.results?.[0]?.elevation;
      if (typeof elev === 'number' && Number.isFinite(elev)) {
        return Math.round(elev);
      }
    }
  } catch {
    // Ignore
  }

  return null;
}

async function fetchDrivingRouteSummary(
  origin: GeoPoint,
  destination: GeoPoint
): Promise<{ distanceMeters: number; durationSeconds: number } | null> {
  const payload = {
    locations: [
      { lat: origin.latitude, lon: origin.longitude, type: 'break' },
      { lat: destination.latitude, lon: destination.longitude, type: 'break' },
    ],
    costing: 'auto',
    costing_options: {
      auto: {
        use_tracks: 0.35,
        use_highways: 0.85,
        use_tolls: 0.5,
      },
    },
    directions_options: { units: 'kilometers', language: 'es-ES' },
  };

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6500);
    const res = await fetch(
      `https://valhalla1.openstreetmap.de/route?json=${encodeURIComponent(
        JSON.stringify(payload)
      )}`,
      {
        signal: controller.signal,
        headers: { 'User-Agent': 'AppTurismoCelendin/1.0' },
      }
    );
    clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as {
        trip?: { summary?: { length?: number; time?: number } };
      };
      const lenKm = Number(data?.trip?.summary?.length);
      const timeSec = Number(data?.trip?.summary?.time);
      if (Number.isFinite(lenKm) && lenKm > 0 && Number.isFinite(timeSec)) {
        return { distanceMeters: lenKm * 1000, durationSeconds: timeSec };
      }
    }
  } catch {
    // Fallback OSRM
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const osrmUrl =
      `https://router.project-osrm.org/route/v1/driving/` +
      `${origin.longitude.toFixed(5)},${origin.latitude.toFixed(5)};` +
      `${destination.longitude.toFixed(5)},${destination.latitude.toFixed(5)}` +
      `?overview=false`;
    const res = await fetch(osrmUrl, { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as {
        routes?: Array<{ distance?: number; duration?: number }>;
      };
      const first = data?.routes?.[0];
      if (first && Number(first.distance) > 0 && Number(first.duration) > 0) {
        return {
          distanceMeters: Number(first.distance),
          durationSeconds: Number(first.duration) * 1.25,
        };
      }
    }
  } catch {
    // Fallback haversine
  }

  return null;
}

export async function estimatePlaceMetricsFromCelendin(
  destination: GeoPoint
): Promise<{
  distanciaCorta: string;
  tiempoEstimado: string;
  altitudTexto?: string;
}> {
  const [roadSummary, elevationMeters] = await Promise.all([
    fetchDrivingRouteSummary(CELENDIN_CENTER, destination),
    fetchElevationMeters(destination.latitude, destination.longitude),
  ]);

  const rawLineKm = haversineDistanceKm(CELENDIN_CENTER, destination);
  const hasRoad = Boolean(roadSummary && roadSummary.distanceMeters > 50);
  const routeDistKm = hasRoad
    ? roadSummary!.distanceMeters / 1000
    : rawLineKm * 1.45;

  const distanciaCorta =
    routeDistKm < 0.4
      ? 'Centro'
      : routeDistKm < 1
      ? `${Math.round(routeDistKm * 1000)} m`
      : `${routeDistKm.toFixed(1)} km`;

  const mins = hasRoad
    ? Math.max(1, Math.round(roadSummary!.durationSeconds / 60))
    : Math.max(1, Math.round((routeDistKm / 30) * 60));

  const compactTime =
    mins < 60
      ? `${mins} min`
      : mins % 60 > 0
      ? `${Math.floor(mins / 60)} h ${mins % 60} min`
      : `${Math.floor(mins / 60)} h`;

  const tiempoEstimado = `${compactTime} en auto`;
  const altitudTexto =
    elevationMeters !== null
      ? `${elevationMeters.toLocaleString('en-US')} m`
      : undefined;

  return {
    distanciaCorta,
    tiempoEstimado,
    ...(altitudTexto ? { altitudTexto } : {}),
  };
}
