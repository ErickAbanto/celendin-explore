import React, { type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { openGoogleMapsLocation } from '../../../native/externalLinks';
import MapEmbedView from '../../../ui/MapEmbedView';
import type { GeoPoint } from '../../../utils/placeGeocoding';
import type { PlaceFormState, ThemeColors } from '../../../types/models';
import { placeMapSectionStyles as styles } from './PlaceMapSection.styles';

export interface PlaceMapSectionProps {
  form: PlaceFormState;
  setForm: Dispatch<SetStateAction<PlaceFormState>>;
  colors: ThemeColors;
  inputStyle: StyleProp<TextStyle>;
  locating: boolean;
  coordHint: string | null;
  parsedLat: number;
  parsedLng: number;
  hasValidCoords: boolean;
  placeMapPreviewUrl: string | null;
  manualCoordsRef: MutableRefObject<boolean>;
  manualMapsQueryRef: MutableRefObject<boolean>;
  onMapEmbedChange: (val: string) => void;
  onGeocodeQuery: () => Promise<void>;
  onUseCurrentGps: () => Promise<void>;
  onMapPreviewCoordsDetected: (coords: GeoPoint) => void;
}

export default function PlaceMapSection({
  form,
  setForm,
  colors,
  inputStyle,
  locating,
  coordHint,
  parsedLat,
  parsedLng,
  hasValidCoords,
  placeMapPreviewUrl,
  manualCoordsRef,
  manualMapsQueryRef,
  onMapEmbedChange,
  onGeocodeQuery,
  onUseCurrentGps,
  onMapPreviewCoordsDetected,
}: PlaceMapSectionProps) {
  return (
    <>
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
        onChangeText={onMapEmbedChange}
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
        Coordenadas del lugar (Latitud / Longitud)
      </Text>
      <View style={styles.twoCols}>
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
            {
              backgroundColor: colors.primarySoft,
              borderColor: colors.primaryLight,
            },
          ]}
          disabled={locating}
          onPress={() => {
            void onGeocodeQuery();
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
          <Text
            style={[styles.coordActionText, { color: colors.primaryLight }]}
          >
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
            void onUseCurrentGps();
          }}
        >
          <Ionicons
            name="locate-outline"
            size={14}
            color={colors.primaryLight}
          />
          <Text style={[styles.coordActionText, { color: colors.text }]}>
            Usar mi GPS
          </Text>
        </Pressable>
      </View>

      {locating && (
        <View style={styles.locatingRow}>
          <ActivityIndicator size="small" color={colors.primaryLight} />
          <Text
            style={[
              styles.inputHint,
              { color: colors.primaryLight, marginTop: 0 },
            ]}
          >
            Buscando coordenadas...
          </Text>
        </View>
      )}
      {hasValidCoords && !locating && (
        <Text style={[styles.coordOkText, { color: colors.primaryLight }]}>
          ✓ Coordenadas detectadas: ({parsedLat.toFixed(5)},{' '}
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
            onCoordsDetected={onMapPreviewCoordsDetected}
          />
        </View>
      ) : null}
    </>
  );
}
