import React, {
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { DIR_CATEGORIES } from '../../../constants/adminDefaults';
import type { DirFormState, ThemeColors } from '../../../types/models';
import { directoryFormStyles as styles } from './DirectoryForm.styles';

export interface DirectoryFormProps {
  form: DirFormState;
  setForm: Dispatch<SetStateAction<DirFormState>>;
  colors: ThemeColors;
  renderImagePicker: () => ReactNode;
}

export default function DirectoryForm({
  form,
  setForm,
  colors,
  renderImagePicker,
}: DirectoryFormProps) {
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
      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
        Nombre del establecimiento *
      </Text>
      <TextInput
        style={inputStyle}
        placeholder="Ej. Restaurant La Reserve"
        placeholderTextColor={colors.textMuted}
        value={form.nombre}
        onChangeText={(t) => setForm((p) => ({ ...p, nombre: t }))}
      />

      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
        Categoría
      </Text>
      <View style={styles.chipsRow}>
        {DIR_CATEGORIES.map((cat) => {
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
        Especialidad / Servicio *
      </Text>
      <TextInput
        style={inputStyle}
        placeholder="Ej. Cuy frito, chocolate artesanal, hotel..."
        placeholderTextColor={colors.textMuted}
        value={form.especialidad}
        onChangeText={(t) => setForm((p) => ({ ...p, especialidad: t }))}
      />

      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
        Dirección *
      </Text>
      <TextInput
        style={inputStyle}
        placeholder="Ej. Jr. José Gálvez 404-A, Celendín"
        placeholderTextColor={colors.textMuted}
        value={form.direccion}
        onChangeText={(t) => setForm((p) => ({ ...p, direccion: t }))}
      />

      <View style={styles.threeCols}>
        <View style={styles.col}>
          <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
            Rango de precio
          </Text>
          <TextInput
            style={inputStyle}
            placeholder="S/ 20 - S/ 45"
            placeholderTextColor={colors.textMuted}
            value={form.rangoPrecio}
            onChangeText={(t) => setForm((p) => ({ ...p, rangoPrecio: t }))}
          />
        </View>

        <View style={styles.col}>
          <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
            Teléfono / WhatsApp
          </Text>
          <TextInput
            style={inputStyle}
            placeholder="976579996"
            placeholderTextColor={colors.textMuted}
            value={form.telefono}
            onChangeText={(t) => setForm((p) => ({ ...p, telefono: t }))}
            keyboardType="phone-pad"
          />
        </View>
      </View>

      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
        Negocio destacado (monetización / auspicio)
      </Text>
      <View style={styles.chipsRow}>
        {[
          { val: true, label: 'Destacado / Recomendado' },
          { val: false, label: 'Estándar' },
        ].map((opt) => {
          const active = Boolean(form.esDestacado) === opt.val;
          return (
            <Pressable
              key={opt.label}
              style={[
                styles.catChip,
                active
                  ? styles.catChipActive
                  : { backgroundColor: colors.card, borderColor: colors.border },
              ]}
              onPress={() => setForm((p) => ({ ...p, esDestacado: opt.val }))}
            >
              <Text
                style={[
                  styles.catChipText,
                  { color: active ? '#FFFFFF' : colors.text },
                ]}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {Boolean(form.esDestacado) && (
        <>
          <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
            Etiqueta promocional (opcional)
          </Text>
          <TextInput
            style={inputStyle}
            placeholder="Ej. Recomendado / Auspiciado"
            placeholderTextColor={colors.textMuted}
            value={form.etiquetaPromo || ''}
            onChangeText={(t) => setForm((p) => ({ ...p, etiquetaPromo: t }))}
          />
        </>
      )}

      {renderImagePicker()}
    </>
  );
}
