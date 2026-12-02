import React, {
  useMemo,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PLACE_CATEGORIES } from '../../../constants/adminDefaults';
import { openGoogleMapsLocation } from '../../../native/externalLinks';
import { getGoogleMapsEmbedUrl } from '../../../utils/maps';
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
  const placeMapPreviewUrl = useMemo(() => {
    const hasMapData =
      form.mapEmbedUrl?.trim() ||
      form.mapsQuery?.trim() ||
      form.nombre?.trim() ||
      form.ubicacion?.trim();
    if (!hasMapData) return null;
    return getGoogleMapsEmbedUrl({
      nombre: form.nombre || 'Celendín',
      ubicacion: form.ubicacion || 'Celendín',
      mapEmbedUrl: form.mapEmbedUrl,
      mapsQuery: form.mapsQuery,
    });
  }, [form.mapEmbedUrl, form.mapsQuery, form.nombre, form.ubicacion]);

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
        onChangeText={(t) => setForm((p) => ({ ...p, ubicacion: t }))}
      />

      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
        Ubicación corta (para tarjeta en lista)
      </Text>
      <TextInput
        style={inputStyle}
        placeholder="Ej. Huasmín, Celendín"
        placeholderTextColor={colors.textMuted}
        value={form.direccionCorta}
        onChangeText={(t) => setForm((p) => ({ ...p, direccionCorta: t }))}
      />

      <View style={styles.threeCols}>
        <View style={styles.col}>
          <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
            Distancia
          </Text>
          <TextInput
            style={inputStyle}
            placeholder="Ej. 32 km o Centro"
            placeholderTextColor={colors.textMuted}
            value={form.distanciaCorta}
            onChangeText={(t) => setForm((p) => ({ ...p, distanciaCorta: t }))}
          />
        </View>
        <View style={styles.col}>
          <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
            Altitud
          </Text>
          <TextInput
            style={inputStyle}
            placeholder="Ej. 2,840 m"
            placeholderTextColor={colors.textMuted}
            value={form.altitudTexto}
            onChangeText={(t) => setForm((p) => ({ ...p, altitudTexto: t }))}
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
            placeholder="50 min en auto + 30 min"
            placeholderTextColor={colors.textMuted}
            value={form.tiempoEstimado}
            onChangeText={(t) => setForm((p) => ({ ...p, tiempoEstimado: t }))}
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
        onChangeText={(t) => setForm((p) => ({ ...p, mapEmbedUrl: t }))}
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
        onChangeText={(t) => setForm((p) => ({ ...p, mapsQuery: t }))}
      />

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
                  mapsQuery: form.mapsQuery,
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
                Probar en Google Maps
              </Text>
            </Pressable>
          </View>
          <MapEmbedView
            embedSrc={placeMapPreviewUrl}
            colors={colors}
            height={190}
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
});
