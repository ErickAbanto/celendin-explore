import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PLACE_CATEGORIES } from '../../../constants/adminDefaults';
import { openGoogleMapsLocation } from '../../../native/externalLinks';
import {
  getCurrentUserCoordinates,
  requestLocationPermission,
} from '../../../native/platformPermissions';
import {
  geocodePlaceInGoogle,
  resolvePlaceMapLink,
} from '../../../services/api';
import { estimatePlaceMetricsFromCelendin } from '../../../native/offlineMapStorage';
import { getGoogleMapsEmbedUrl } from '../../../utils/maps';
import {
  extractCoordsFromMapInput,
  geocodePlaceWithDetails,
  reverseGeocodeCoords,
  type GeocodedPlaceResult,
  type GeoPoint,
} from '../../../utils/offlineMapMath';
import MapEmbedView from '../../../ui/MapEmbedView';
import type { PlaceFormState, ThemeColors } from '../../../types/models';

export interface PlaceFormProps {
  form: PlaceFormState;
  setForm: Dispatch<SetStateAction<PlaceFormState>>;
  colors: ThemeColors;
  renderImagePicker: () => ReactNode;
}

export default function PlaceForm({
  form,
  setForm,
  colors,
  renderImagePicker,
}: PlaceFormProps) {
  const [locating, setLocating] = useState(false);
  const [coordHint, setCoordHint] = useState<string | null>(null);
  const initialNombreRef = useRef(form.nombre);
  const initialMapsQueryRef = useRef(form.mapsQuery);
  const manualCoordsRef = useRef(
    Boolean(form.lat.trim() && form.lng.trim())
  );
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

  // Mantener Referencia de búsqueda en Google Maps sincronizada con el nombre mientras no sea editada manualmente
  useEffect(() => {
    const nombreTrim = form.nombre.trim();
    if (!nombreTrim || manualMapsQueryRef.current) return;
    const ubTrim = form.ubicacion
      .replace(/[·,]\s*Cajamarca.*$/i, '')
      .trim();
    const nextQuery = ubTrim
      ? `${nombreTrim}, ${ubTrim}, Cajamarca, Perú`
      : `${nombreTrim}, Celendín, Cajamarca, Perú`;
    setForm((p) =>
      p.mapsQuery === nextQuery ? p : { ...p, mapsQuery: nextQuery }
    );
  }, [form.nombre, form.ubicacion, setForm]);

  // Autocompletado automático con debounce de 800 ms al escribir el nombre del lugar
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
          if (!cancelled) {
            setCoordHint(null);
          }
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

  // Autocompletado automático al escribir en "Referencia de búsqueda en Google Maps"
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
            // Aunque OSM no tenga el punto exacto, actualiza nombre/ubicación base y deja que Google Maps abajo muestre la búsqueda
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

  // Calcular automáticamente Distancia, Altitud y Tiempo estimado (considerando curvas reales de carretera) al obtener coordenadas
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
          setForm((p) => ({
            ...p,
            distanciaCorta: manualDistanciaRef.current
              ? p.distanciaCorta
              : metrics.distanciaCorta,
            altitudTexto: manualAltitudRef.current
              ? p.altitudTexto
              : metrics.altitudTexto || p.altitudTexto || '2,625 m',
            tiempoEstimado: manualTiempoRef.current
              ? p.tiempoEstimado
              : metrics.tiempoEstimado,
          }));
        } catch {
          // Mantiene valores actuales si falla la consulta
        }
      })();
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [hasValidCoords, parsedLat, parsedLng, setForm]);

  const handleMapEmbedChange = (t: string) => {
    const extracted = extractCoordsFromMapInput(t);
    if (extracted) {
      manualCoordsRef.current = true;
      setForm((p) => ({
        ...p,
        mapEmbedUrl: t,
        lat: String(Number(extracted.latitude.toFixed(6))),
        lng: String(Number(extracted.longitude.toFixed(6))),
      }));
      setCoordHint('Coordenadas detectadas desde Google Maps. Completando dirección...');
      void applyResolvedLocationDetails(
        extracted.latitude,
        extracted.longitude
      );
      return;
    }

    setForm((p) => ({ ...p, mapEmbedUrl: t }));

    const trimmed = t.trim();
    if (
      /^https?:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps|maps\.google\.com|www\.google\.com\/maps|google\.com\/maps)/i.test(
        trimmed
      )
    ) {
      setLocating(true);
      setCoordHint('Extrayendo coordenadas desde el enlace de Google Maps...');
      void resolvePlaceMapLink(trimmed)
        .then(async (resolved) => {
          if (
            typeof resolved.lat === 'number' &&
            typeof resolved.lng === 'number'
          ) {
            manualCoordsRef.current = true;
            await applyResolvedLocationDetails(
              resolved.lat,
              resolved.lng,
              resolved.placeName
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
        await applyResolvedLocationDetails(fromText.latitude, fromText.longitude);
        setCoordHint(
          `Punto ubicado: ${fromText.latitude.toFixed(5)}, ${fromText.longitude.toFixed(5)}`
        );
        return;
      }
      const result = await geocodePlaceWithDetails(query, geocodePlaceInGoogle);
      if (result) {
        manualCoordsRef.current = false;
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
          'No se encontró en OSM; toca "Probar en Google Maps", ubica el lugar y pega el enlace aquí.'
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

  const inputStyle = [
    styles.textInput,
    {
      backgroundColor: colors.card,
      borderColor: colors.border,
      color: colors.text,
    },
  ];

  return (
    <>
      <View
        style={[
          styles.formSectionHeader,
          { backgroundColor: colors.primarySoft },
        ]}
      >
        <Ionicons
          name="information-circle-outline"
          size={16}
          color={colors.primaryLight}
        />
        <Text
          style={[styles.formSectionTitle, { color: colors.primaryLight }]}
        >
          1. Información General del Lugar
        </Text>
      </View>

      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
        Nombre del lugar turístico *
      </Text>
      <TextInput
        style={inputStyle}
        placeholder="Ej. Catarata El Cornelio / Laguna de Mamacocha"
        placeholderTextColor={colors.textMuted}
        value={form.nombre}
        onChangeText={(t) => setForm((p) => ({ ...p, nombre: t }))}
      />

      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
        Categoría
      </Text>
      <View style={styles.chipsRow}>
        {PLACE_CATEGORIES.map((cat) => {
          const active = form.categoria === cat;
          return (
            <Pressable
              key={cat}
              style={[
                styles.catChip,
                active
                  ? styles.catChipActive
                  : { backgroundColor: colors.card, borderColor: colors.border },
              ]}
              onPress={() => setForm((p) => ({ ...p, categoria: cat }))}
            >
              <Text
                style={[
                  styles.catChipText,
                  { color: active ? '#FFFFFF' : colors.text },
                ]}
              >
                {cat}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
        ¿Mostrar en Destacados de Celendín (Inicio)?
      </Text>
      <View style={styles.chipsRow}>
        <Pressable
          style={[
            styles.catChip,
            styles.featuredOptionChip,
            form.esExperienciaHoy
              ? styles.catChipActive
              : { backgroundColor: colors.card, borderColor: colors.border },
          ]}
          onPress={() => setForm((p) => ({ ...p, esExperienciaHoy: true }))}
        >
          <Ionicons
            name={form.esExperienciaHoy ? 'star' : 'star-outline'}
            size={14}
            color={form.esExperienciaHoy ? '#FBBF24' : colors.textSecondary}
          />
          <Text
            style={[
              styles.catChipText,
              { color: form.esExperienciaHoy ? '#FFFFFF' : colors.text },
            ]}
          >
            Marcar como Destacado
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.catChip,
            styles.featuredOptionChip,
            !form.esExperienciaHoy
              ? styles.catChipActive
              : { backgroundColor: colors.card, borderColor: colors.border },
          ]}
          onPress={() => setForm((p) => ({ ...p, esExperienciaHoy: false }))}
        >
          <Ionicons
            name={
              !form.esExperienciaHoy ? 'close-circle' : 'close-circle-outline'
            }
            size={14}
            color={!form.esExperienciaHoy ? '#FFFFFF' : colors.textSecondary}
          />
          <Text
            style={[
              styles.catChipText,
              { color: !form.esExperienciaHoy ? '#FFFFFF' : colors.text },
            ]}
          >
            No Destacado
          </Text>
        </Pressable>
      </View>

      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
        Ubicación completa (para ficha de detalle) *
      </Text>
      <TextInput
        style={inputStyle}
        placeholder="Ej. C.P. Jerez, Huasmín · Celendín"
        placeholderTextColor={colors.textMuted}
        value={form.ubicacion}
        onChangeText={(t) => {
          manualUbicacionRef.current = Boolean(t.trim());
          setForm((p) => ({ ...p, ubicacion: t }));
        }}
      />

      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
        Ubicación corta (para tarjeta en lista)
      </Text>
      <TextInput
        style={inputStyle}
        placeholder="Ej. Huasmín, Celendín"
        placeholderTextColor={colors.textMuted}
        value={form.direccionCorta}
        onChangeText={(t) => {
          manualDireccionRef.current = Boolean(t.trim());
          setForm((p) => ({ ...p, direccionCorta: t }));
        }}
      />

      <View style={styles.threeCols}>
        <View style={styles.col}>
          <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
            Distancia
          </Text>
          <TextInput
            style={inputStyle}
            placeholder="Auto desde mapa"
            placeholderTextColor={colors.textMuted}
            value={form.distanciaCorta}
            onChangeText={(t) => {
              manualDistanciaRef.current = Boolean(t.trim());
              setForm((p) => ({ ...p, distanciaCorta: t }));
            }}
          />
        </View>
        <View style={styles.col}>
          <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
            Altitud
          </Text>
          <TextInput
            style={inputStyle}
            placeholder="Auto según mapa"
            placeholderTextColor={colors.textMuted}
            value={form.altitudTexto}
            onChangeText={(t) => {
              manualAltitudRef.current = Boolean(t.trim());
              setForm((p) => ({ ...p, altitudTexto: t }));
            }}
          />
        </View>
        <View style={styles.col}>
          <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
            Entrada
          </Text>
          <TextInput
            style={inputStyle}
            placeholder="Libre o S/ 5.00"
            placeholderTextColor={colors.textMuted}
            value={form.precioTexto}
            onChangeText={(t) => setForm((p) => ({ ...p, precioTexto: t }))}
          />
        </View>
      </View>

      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
        Descripción del lugar *
      </Text>
      <TextInput
        style={[inputStyle, styles.textArea]}
        placeholder="Describe el atractivo turístico, paisaje, historia..."
        placeholderTextColor={colors.textMuted}
        value={form.desc}
        onChangeText={(t) => setForm((p) => ({ ...p, desc: t }))}
        multiline
      />

      <View
        style={[
          styles.formSectionHeader,
          { backgroundColor: colors.primarySoft, marginTop: 18 },
        ]}
      >
        <Ionicons
          name="compass-outline"
          size={16}
          color={colors.primaryLight}
        />
        <Text
          style={[styles.formSectionTitle, { color: colors.primaryLight }]}
        >
          2. Detalles de Visita y Recomendaciones
        </Text>
      </View>

      <View style={styles.threeCols}>
        <View style={styles.col}>
          <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
            Horario de atención
          </Text>
          <TextInput
            style={inputStyle}
            placeholder="6:30 am – 4:30 pm"
            placeholderTextColor={colors.textMuted}
            value={form.horario}
            onChangeText={(t) => setForm((p) => ({ ...p, horario: t }))}
          />
        </View>
        <View style={styles.col}>
          <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
            Tiempo estimado
          </Text>
          <TextInput
            style={inputStyle}
            placeholder="Auto según curvas"
            placeholderTextColor={colors.textMuted}
            value={form.tiempoEstimado}
            onChangeText={(t) => {
              manualTiempoRef.current = Boolean(t.trim());
              setForm((p) => ({ ...p, tiempoEstimado: t }));
            }}
          />
        </View>
      </View>

      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
        ¿Qué llevar? (Recomendaciones al viajero)
      </Text>
      <TextInput
        style={inputStyle}
        placeholder="Ej. Calzado de trekking, impermeable, bloqueador y agua."
        placeholderTextColor={colors.textMuted}
        value={form.llevar}
        onChangeText={(t) => setForm((p) => ({ ...p, llevar: t }))}
      />

      <View style={styles.threeCols}>
        <View style={styles.col}>
          <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
            Mejor horario de visita
          </Text>
          <TextInput
            style={inputStyle}
            placeholder="7:30 am – 1:30 pm"
            placeholderTextColor={colors.textMuted}
            value={form.mejorHorario}
            onChangeText={(t) => setForm((p) => ({ ...p, mejorHorario: t }))}
          />
        </View>
        <View style={styles.col}>
          <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
            Nivel de dificultad
          </Text>
          <TextInput
            style={inputStyle}
            placeholder="Fácil / Moderada"
            placeholderTextColor={colors.textMuted}
            value={form.dificultad}
            onChangeText={(t) => setForm((p) => ({ ...p, dificultad: t }))}
          />
        </View>
      </View>

      <View
        style={[
          styles.formSectionHeader,
          { backgroundColor: colors.primarySoft, marginTop: 18 },
        ]}
      >
        <Ionicons name="map-outline" size={16} color={colors.primaryLight} />
        <Text
          style={[styles.formSectionTitle, { color: colors.primaryLight }]}
        >
          3. Mapa donde se encuentra el Lugar
        </Text>
      </View>

      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
        Enlace o código iframe de Google Maps
      </Text>
      <TextInput
        style={inputStyle}
        placeholder='Pega el link de Google Maps o <iframe src="...">'
        placeholderTextColor={colors.textMuted}
        value={form.mapEmbedUrl}
        onChangeText={handleMapEmbedChange}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Text style={[styles.inputHint, { color: colors.textMuted }]}>
        Puedes pegar el enlace de Google Maps (Compartir → Insertar un mapa) o
        escribir la referencia de búsqueda abajo.
      </Text>

      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
        Referencia de búsqueda en Google Maps
      </Text>
      <TextInput
        style={inputStyle}
        placeholder="Ej. Catarata El Cornelio, Huasmin, Celendin, Cajamarca"
        placeholderTextColor={colors.textMuted}
        value={form.mapsQuery}
        onChangeText={(t) => {
          const hasText = Boolean(t.trim());
          manualMapsQueryRef.current = hasText;
          if (hasText) {
            manualCoordsRef.current = false;
          }
          setForm((p) => ({ ...p, mapsQuery: t }));
        }}
      />

      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
        Coordenadas para Mapa Offline (Latitud / Longitud)
      </Text>
      <View style={styles.threeCols}>
        <View style={styles.col}>
        <TextInput
          style={inputStyle}
          placeholder="Lat (ej. -6.8659)"
          placeholderTextColor={colors.textMuted}
          value={form.lat}
          onChangeText={(t) => {
            setForm((p) => {
              manualCoordsRef.current = Boolean(t.trim() || p.lng.trim());
              return { ...p, lat: t };
            });
          }}
          keyboardType="numbers-and-punctuation"
        />
      </View>
      <View style={styles.col}>
        <TextInput
          style={inputStyle}
          placeholder="Lng (ej. -78.1449)"
          placeholderTextColor={colors.textMuted}
          value={form.lng}
          onChangeText={(t) => {
            setForm((p) => {
              manualCoordsRef.current = Boolean(p.lat.trim() || t.trim());
              return { ...p, lng: t };
            });
          }}
          keyboardType="numbers-and-punctuation"
        />
        </View>
      </View>

      <View style={styles.coordBtnRow}>
        <Pressable
          style={[
            styles.coordActionBtn,
            { backgroundColor: colors.primarySoft, borderColor: colors.primaryLight },
          ]}
          disabled={locating}
          onPress={() => {
            void handleGeocodeQuery();
          }}
        >
          {locating ? (
            <ActivityIndicator size="small" color={colors.primaryLight} />
          ) : (
            <Ionicons
              name="search-outline"
              size={14}
              color={colors.primaryLight}
            />
          )}
          <Text style={[styles.coordActionText, { color: colors.primaryLight }]}>
            Ubicar por nombre
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.coordActionBtn,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
          disabled={locating}
          onPress={() => {
            void handleUseCurrentGps();
          }}
        >
          <Ionicons name="locate-outline" size={14} color={colors.primaryLight} />
          <Text style={[styles.coordActionText, { color: colors.text }]}>
            Usar mi GPS
          </Text>
        </Pressable>
      </View>

      {locating && (
        <View style={styles.locatingRow}>
          <ActivityIndicator size="small" color={colors.primaryLight} />
          <Text style={[styles.inputHint, { color: colors.primaryLight, marginTop: 0 }]}>
            Buscando coordenadas...
          </Text>
        </View>
      )}
      {hasValidCoords && !locating && (
        <Text style={[styles.coordOkText, { color: colors.primaryLight }]}>
          ✓ Aparecerá en el Mapa Offline en ({parsedLat.toFixed(5)},{' '}
          {parsedLng.toFixed(5)})
        </Text>
      )}
      {!!coordHint && !hasValidCoords && !locating && (
        <Text style={[styles.inputHint, { color: colors.textMuted }]}>
          {coordHint}
        </Text>
      )}

      {placeMapPreviewUrl ? (
        <View style={styles.mapPreviewSection}>
          <View style={styles.mapPreviewTitleRow}>
            <Text
              style={[
                styles.inputLabel,
                { color: colors.textSecondary, marginTop: 0, marginBottom: 0 },
              ]}
            >
              Vista previa del mapa en Detalles
            </Text>
            <Pressable
              style={styles.testMapsLinkBtn}
              onPress={() =>
                openGoogleMapsLocation({
                  nombre: form.nombre || 'Celendín',
                  mapsQuery:
                    form.mapsQuery.trim() ||
                    `${form.nombre || 'Celendín'}, ${form.ubicacion || 'Celendín'}, Cajamarca, Perú`,
                  ...(manualCoordsRef.current && hasValidCoords
                    ? { lat: parsedLat, lng: parsedLng }
                    : {}),
                })
              }
            >
              <Ionicons
                name="open-outline"
                size={13}
                color={colors.primaryLight}
              />
              <Text
                style={[styles.testMapsLinkText, { color: colors.primaryLight }]}
              >
                Buscar en Google Maps
              </Text>
            </Pressable>
          </View>
          <MapEmbedView
            embedSrc={placeMapPreviewUrl}
            colors={colors}
            height={190}
            onCoordsDetected={handleMapPreviewCoordsDetected}
          />
        </View>
      ) : null}

      {renderImagePicker()}
    </>
  );
}

const styles = StyleSheet.create({
  formSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 9,
    marginTop: 4,
  },
  formSectionTitle: { fontSize: 12.5, fontWeight: '800' },
  inputLabel: { fontSize: 12, fontWeight: '700', marginTop: 11, marginBottom: 5 },
  textInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13.5,
  },
  textArea: { minHeight: 72, textAlignVertical: 'top' },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 6,
  },
  featuredOptionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  catChipActive: { backgroundColor: '#0F5C41', borderColor: '#0F5C41' },
  catChipText: { fontSize: 12, fontWeight: '700' },
  threeCols: { flexDirection: 'row', gap: 8 },
  col: { flex: 1 },
  inputHint: { fontSize: 11, lineHeight: 15, marginTop: 4 },
  mapPreviewSection: { marginTop: 12, gap: 6 },
  mapPreviewTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  testMapsLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 2,
  },
  testMapsLinkText: { fontSize: 11.5, fontWeight: '800' },
  coordBtnRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  coordActionBtn: {
    flex: 1,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
  },
  coordActionText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  coordOkText: {
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 6,
  },
  locatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 7,
  },
});
