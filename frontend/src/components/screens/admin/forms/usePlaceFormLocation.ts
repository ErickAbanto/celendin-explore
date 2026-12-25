import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import {
  getCurrentUserCoordinates,
  requestLocationPermission,
} from '../../../native/platformPermissions';
import {
  geocodePlaceInGoogle,
  resolvePlaceMapLink,
} from '../../../services/api';
import { getGoogleMapsEmbedUrl } from '../../../utils/maps';
import {
  buildSmartPlaceFields,
  extractPlaceNameFromMapInput,
} from '../../../utils/placeAutoFill';
import {
  estimatePlaceMetricsFromCelendin,
  extractCoordsFromMapInput,
  geocodePlaceWithDetails,
  isGoogleMapsLink,
  reverseGeocodeCoords,
  type GeocodedPlaceResult,
  type GeoPoint,
} from '../../../utils/placeGeocoding';
import type { PlaceFormState } from '../../../types/models';

export function usePlaceFormLocation(
  form: PlaceFormState,
  setForm: Dispatch<SetStateAction<PlaceFormState>>
) {
  const [locating, setLocating] = useState(false);
  const [coordHint, setCoordHint] = useState<string | null>(null);

  const initialNombreRef = useRef(form.nombre);
  const initialMapsQueryRef = useRef(form.mapsQuery);
  const manualCoordsRef = useRef(Boolean(form.lat.trim() && form.lng.trim()));
  const manualMapsQueryRef = useRef(Boolean(form.mapsQuery.trim()));
  const manualUbicacionRef = useRef(Boolean(form.ubicacion.trim()));
  const manualDireccionRef = useRef(Boolean(form.direccionCorta.trim()));

  const isEditingExisting = Boolean(initialNombreRef.current.trim());
  const manualDistanciaRef = useRef(
    isEditingExisting && Boolean(form.distanciaCorta.trim())
  );
  const manualAltitudRef = useRef(
    isEditingExisting && Boolean(form.altitudTexto.trim())
  );
  const manualTiempoRef = useRef(
    isEditingExisting && Boolean(form.tiempoEstimado.trim())
  );
  const lastMetricsKeyRef = useRef<string | null>(
    isEditingExisting && form.lat.trim() && form.lng.trim()
      ? `${Number(form.lat).toFixed(5)},${Number(form.lng).toFixed(5)}`
      : null
  );

  const applyResolvedLocationDetails = async (
    lat: number,
    lng: number,
    placeNameHint?: string
  ) => {
    const rev = await reverseGeocodeCoords(lat, lng);
    setForm((p) => {
      const nextNombre = p.nombre.trim() || placeNameHint || p.nombre;
      const nextUbicacion = manualUbicacionRef.current
        ? p.ubicacion
        : rev?.fullLoc || p.ubicacion || 'Celendín, Cajamarca';
      const nextDir = manualDireccionRef.current
        ? p.direccionCorta
        : rev?.shortLoc || p.direccionCorta || 'Celendín';
      const nextMapsQuery = manualMapsQueryRef.current
        ? p.mapsQuery
        : [nextNombre.trim(), rev?.shortLoc || 'Celendín', 'Cajamarca, Perú']
            .filter(Boolean)
            .join(', ');
      return {
        ...p,
        nombre: nextNombre,
        lat: String(Number(lat.toFixed(6))),
        lng: String(Number(lng.toFixed(6))),
        ubicacion: nextUbicacion,
        direccionCorta: nextDir,
        mapsQuery: nextMapsQuery,
      };
    });
  };

  useEffect(() => {
    const nombreTrim = form.nombre.trim();
    if (!nombreTrim || manualMapsQueryRef.current) return;
    const ubTrim = form.ubicacion.replace(/[·,]\s*Cajamarca.*$/i, '').trim();
    const nextQuery = ubTrim
      ? `${nombreTrim}, ${ubTrim}, Cajamarca, Perú`
      : `${nombreTrim}, Celendín, Cajamarca, Perú`;
    setForm((p) =>
      p.mapsQuery === nextQuery ? p : { ...p, mapsQuery: nextQuery }
    );
  }, [form.nombre, form.ubicacion, setForm]);

  useEffect(() => {
    const trimmed = form.nombre.trim();
    if (trimmed.length < 3 || trimmed === initialNombreRef.current.trim()) {
      return undefined;
    }

    let cancelled = false;
    const timer = setTimeout(() => {
      void (async () => {
        setLocating(true);
        setCoordHint('Buscando coordenadas en Google Maps...');
        try {
          const geo = await geocodePlaceWithDetails(
            `${trimmed}, Celendín, Cajamarca, Perú`,
            geocodePlaceInGoogle
          );
          if (!cancelled && geo && !manualCoordsRef.current) {
            setForm((p) => ({
              ...p,
              lat: String(Number(geo.latitude.toFixed(6))),
              lng: String(Number(geo.longitude.toFixed(6))),
              ubicacion: manualUbicacionRef.current
                ? p.ubicacion
                : geo.fullLoc || p.ubicacion || 'Celendín, Cajamarca',
              direccionCorta: manualDireccionRef.current
                ? p.direccionCorta
                : geo.shortLoc || p.direccionCorta || 'Celendín',
            }));
            setCoordHint(
              `Ubicación y coordenadas encontradas: ${geo.latitude.toFixed(5)}, ${geo.longitude.toFixed(5)}`
            );
            return;
          }
          if (!cancelled) {
            setCoordHint(
              'No hallado en OSM; puedes ubicarlo en Google Maps abajo y pegar el enlace para llenar las coordenadas.'
            );
          }
        } catch {
          if (!cancelled) setCoordHint(null);
        } finally {
          if (!cancelled) setLocating(false);
        }
      })();
    }, 800);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [form.nombre, setForm]);

  useEffect(() => {
    const trimmed = form.mapsQuery.trim();
    if (
      !manualMapsQueryRef.current ||
      trimmed.length < 3 ||
      trimmed === initialMapsQueryRef.current.trim()
    ) {
      return undefined;
    }

    let cancelled = false;
    const timer = setTimeout(() => {
      void (async () => {
        setLocating(true);
        setCoordHint('Buscando lugar en el mapa...');
        try {
          const direct = extractCoordsFromMapInput(trimmed);
          const geo =
            direct ||
            (await geocodePlaceWithDetails(
              /celend[ií]n|cajamarca|per[uú]/i.test(trimmed)
                ? trimmed
                : `${trimmed}, Celendín, Cajamarca, Perú`,
              geocodePlaceInGoogle
            ));

          if (cancelled) return;
          const shortTitle = trimmed.split(',')[0]?.trim() || trimmed;

          if (geo) {
            const detailedGeo: GeocodedPlaceResult | null = direct ? null : geo;
            const rev =
              direct && !detailedGeo?.fullLoc
                ? await reverseGeocodeCoords(geo.latitude, geo.longitude)
                : null;
            if (cancelled) return;
            const fullLoc =
              detailedGeo?.fullLoc ||
              rev?.fullLoc ||
              `${shortTitle} · Celendín, Cajamarca`;
            const shortLoc =
              detailedGeo?.shortLoc || rev?.shortLoc || 'Celendín';

            setForm((p) => ({
              ...p,
              nombre: p.nombre.trim() ? p.nombre : shortTitle,
              lat: String(Number(geo.latitude.toFixed(6))),
              lng: String(Number(geo.longitude.toFixed(6))),
              ubicacion: manualUbicacionRef.current ? p.ubicacion : fullLoc,
              direccionCorta: manualDireccionRef.current
                ? p.direccionCorta
                : shortLoc,
            }));
            setCoordHint(
              `Ubicado automáticamente: ${geo.latitude.toFixed(5)}, ${geo.longitude.toFixed(5)}`
            );
          } else {
            setForm((p) => ({
              ...p,
              nombre: p.nombre.trim() ? p.nombre : shortTitle,
              ubicacion: manualUbicacionRef.current
                ? p.ubicacion
                : `${shortTitle} · Celendín, Cajamarca`,
              direccionCorta: manualDireccionRef.current
                ? p.direccionCorta
                : 'Celendín',
            }));
            setCoordHint(
              'Buscando en Google Maps abajo; si deseas fijar pin exacto en Offline, pega el enlace de Google Maps.'
            );
          }
        } catch {
          if (!cancelled) setCoordHint(null);
        } finally {
          if (!cancelled) setLocating(false);
        }
      })();
    }, 800);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [form.mapsQuery, setForm]);

  const parsedLat = Number(form.lat);
  const parsedLng = Number(form.lng);
  const hasValidCoords =
    form.lat.trim() !== '' &&
    form.lng.trim() !== '' &&
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLng) &&
    Math.abs(parsedLat) <= 90 &&
    Math.abs(parsedLng) <= 180;

  const computedMapPreviewUrl = useMemo(() => {
    const hasMapData =
      hasValidCoords ||
      form.mapEmbedUrl?.trim() ||
      form.mapsQuery?.trim() ||
      form.nombre?.trim() ||
      form.ubicacion?.trim();
    if (!hasMapData) return null;
    return getGoogleMapsEmbedUrl(
      {
        nombre: form.nombre || 'Celendín',
        ubicacion: form.ubicacion || 'Celendín',
        mapEmbedUrl: form.mapEmbedUrl,
        mapsQuery: form.mapsQuery,
        lat: hasValidCoords ? parsedLat : null,
        lng: hasValidCoords ? parsedLng : null,
      },
      {
        preferNameQuery:
          !form.mapEmbedUrl.trim() &&
          (!manualCoordsRef.current || manualMapsQueryRef.current),
      }
    );
  }, [
    hasValidCoords,
    parsedLat,
    parsedLng,
    form.mapEmbedUrl,
    form.mapsQuery,
    form.nombre,
    form.ubicacion,
  ]);

  const [placeMapPreviewUrl, setPlaceMapPreviewUrl] = useState<string | null>(
    computedMapPreviewUrl
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setPlaceMapPreviewUrl(computedMapPreviewUrl);
    }, 650);
    return () => clearTimeout(timer);
  }, [computedMapPreviewUrl]);

  useEffect(() => {
    if (!hasValidCoords) return undefined;
    const coordKey = `${parsedLat.toFixed(5)},${parsedLng.toFixed(5)}`;
    if (lastMetricsKeyRef.current === coordKey) return undefined;

    let cancelled = false;
    const timer = setTimeout(() => {
      void (async () => {
        try {
          const metrics = await estimatePlaceMetricsFromCelendin({
            latitude: parsedLat,
            longitude: parsedLng,
          });
          if (cancelled) return;
          lastMetricsKeyRef.current = coordKey;
          setForm((p) => {
            const nextDist = manualDistanciaRef.current
              ? p.distanciaCorta
              : metrics.distanciaCorta;
            const nextAlt = manualAltitudRef.current
              ? p.altitudTexto
              : metrics.altitudTexto || p.altitudTexto || '2,625 m';
            const nextTiempo = manualTiempoRef.current
              ? p.tiempoEstimado
              : metrics.tiempoEstimado;
            const smartFields = buildSmartPlaceFields(p, {
              nombre: p.nombre,
              categoria: p.categoria,
              ubicacion: p.ubicacion,
              distanciaCorta: nextDist,
              altitudTexto: nextAlt,
              tiempoEstimado: nextTiempo,
            });
            return {
              ...p,
              ...smartFields,
              distanciaCorta: nextDist,
              altitudTexto: nextAlt,
              tiempoEstimado: nextTiempo,
            };
          });
        } catch {
          // Mantiene valores actuales
        }
      })();
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [hasValidCoords, parsedLat, parsedLng, setForm]);

  const handleMapEmbedChange = (t: string) => {
    const placeNameHint = extractPlaceNameFromMapInput(t);
    const extracted = extractCoordsFromMapInput(t);
    if (extracted) {
      manualCoordsRef.current = true;
      manualDistanciaRef.current = false;
      manualAltitudRef.current = false;
      manualTiempoRef.current = false;
      lastMetricsKeyRef.current = null;
      setForm((p) => ({
        ...p,
        mapEmbedUrl: t,
        nombre: p.nombre.trim() ? p.nombre : placeNameHint || p.nombre,
        lat: String(Number(extracted.latitude.toFixed(6))),
        lng: String(Number(extracted.longitude.toFixed(6))),
      }));
      setCoordHint('Coordenadas detectadas desde Google Maps. Completando datos...');
      void applyResolvedLocationDetails(
        extracted.latitude,
        extracted.longitude,
        placeNameHint
      );
      return;
    }

    setForm((p) => ({ ...p, mapEmbedUrl: t }));
    const trimmed = t.trim();
    if (isGoogleMapsLink(trimmed)) {
      setLocating(true);
      setCoordHint('Extrayendo coordenadas desde el enlace de Google Maps...');
      void resolvePlaceMapLink(trimmed)
        .then(async (resolved) => {
          if (typeof resolved.lat === 'number' && typeof resolved.lng === 'number') {
            manualCoordsRef.current = true;
            manualDistanciaRef.current = false;
            manualAltitudRef.current = false;
            manualTiempoRef.current = false;
            lastMetricsKeyRef.current = null;
            await applyResolvedLocationDetails(
              resolved.lat,
              resolved.lng,
              resolved.placeName || placeNameHint
            );
            setCoordHint(
              `Coordenadas obtenidas de Google Maps: ${resolved.lat.toFixed(5)}, ${resolved.lng.toFixed(5)}`
            );
          } else {
            setCoordHint(
              'El enlace corto no devolvió coordenadas exactas; copia el enlace desde la barra de Google Maps o usa "Ubicar por nombre".'
            );
          }
        })
        .catch(() => {
          setCoordHint(
            'No se pudo resolver el enlace corto automáticamente; verifica tu sesión o pega el enlace completo con @lat,lng.'
          );
        })
        .finally(() => {
          setLocating(false);
        });
    }
  };

  const handleGeocodeQuery = async () => {
    const query =
      form.mapsQuery.trim() ||
      [form.nombre.trim(), form.ubicacion.trim(), 'Celendín, Cajamarca, Perú']
        .filter(Boolean)
        .join(', ');
    if (!query) {
      setCoordHint('Escribe primero el nombre o la referencia del lugar.');
      return;
    }
    setLocating(true);
    setCoordHint(null);
    try {
      const fromText = extractCoordsFromMapInput(form.mapEmbedUrl || query);
      if (fromText) {
        manualCoordsRef.current = true;
        manualDistanciaRef.current = false;
        manualAltitudRef.current = false;
        manualTiempoRef.current = false;
        lastMetricsKeyRef.current = null;
        await applyResolvedLocationDetails(fromText.latitude, fromText.longitude);
        setCoordHint(
          `Punto ubicado: ${fromText.latitude.toFixed(5)}, ${fromText.longitude.toFixed(5)}`
        );
        return;
      }
      const result = await geocodePlaceWithDetails(query, geocodePlaceInGoogle);
      if (result) {
        manualCoordsRef.current = false;
        manualDistanciaRef.current = false;
        manualAltitudRef.current = false;
        manualTiempoRef.current = false;
        lastMetricsKeyRef.current = null;
        setForm((p) => ({
          ...p,
          lat: String(Number(result.latitude.toFixed(6))),
          lng: String(Number(result.longitude.toFixed(6))),
          ubicacion: manualUbicacionRef.current
            ? p.ubicacion
            : result.fullLoc || p.ubicacion || 'Celendín, Cajamarca',
          direccionCorta: manualDireccionRef.current
            ? p.direccionCorta
            : result.shortLoc || p.direccionCorta || 'Celendín',
        }));
        setCoordHint(
          `Punto ubicado: ${result.latitude.toFixed(5)}, ${result.longitude.toFixed(5)}`
        );
      } else {
        setCoordHint(
          'No se encontró en OSM; toca "Buscar en Google Maps", ubica el lugar y pega el enlace aquí.'
        );
      }
    } finally {
      setLocating(false);
    }
  };

  const handleUseCurrentGps = async () => {
    setLocating(true);
    setCoordHint(null);
    try {
      const perm = await requestLocationPermission(false);
      if (perm.status !== 'granted') {
        setCoordHint('Activa el permiso de ubicación para capturar tu GPS.');
        return;
      }
      const gps = await getCurrentUserCoordinates(false);
      if (gps) {
        manualCoordsRef.current = true;
        await applyResolvedLocationDetails(gps.latitude, gps.longitude);
        setCoordHint(
          `GPS capturado: ${gps.latitude.toFixed(5)}, ${gps.longitude.toFixed(5)}`
        );
      } else {
        setCoordHint('No se pudo obtener la ubicación GPS actual.');
      }
    } finally {
      setLocating(false);
    }
  };

  const handleMapPreviewCoordsDetected = (coords: GeoPoint) => {
    manualCoordsRef.current = true;
    void applyResolvedLocationDetails(coords.latitude, coords.longitude);
    setCoordHint(
      `Coordenadas capturadas desde Google Maps: ${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`
    );
  };

  return {
    locating,
    coordHint,
    parsedLat,
    parsedLng,
    hasValidCoords,
    placeMapPreviewUrl,
    manualCoordsRef,
    manualMapsQueryRef,
    manualUbicacionRef,
    manualDireccionRef,
    manualDistanciaRef,
    manualAltitudRef,
    manualTiempoRef,
    handleMapEmbedChange,
    handleGeocodeQuery,
    handleUseCurrentGps,
    handleMapPreviewCoordsDetected,
  };
}
