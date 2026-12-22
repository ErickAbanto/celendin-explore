import React, { type Dispatch, type SetStateAction } from 'react';
import { Text, TextInput } from 'react-native';
import type { SosFormState, ThemeColors } from '../../../types/models';
import { emergencyFormStyles as styles } from './EmergencyForm.styles';

export interface EmergencyFormProps {
  form: SosFormState;
  setForm: Dispatch<SetStateAction<SosFormState>>;
  colors: ThemeColors;
}

export default function EmergencyForm({
  form,
  setForm,
  colors,
}: EmergencyFormProps) {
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
        Institución de Emergencia *
      </Text>
      <TextInput
        style={inputStyle}
        placeholder="Ej. Comisaría PNP Celendín"
        placeholderTextColor={colors.textMuted}
        value={form.titulo}
        onChangeText={(t) => setForm((p) => ({ ...p, titulo: t }))}
      />

      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
        Número telefónico *
      </Text>
      <TextInput
        style={inputStyle}
        placeholder="Ej. 964 765 077 o 105"
        placeholderTextColor={colors.textMuted}
        value={form.numero}
        onChangeText={(t) => setForm((p) => ({ ...p, numero: t }))}
        keyboardType="phone-pad"
      />

      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
        Dirección / Detalle
      </Text>
      <TextInput
        style={inputStyle}
        placeholder="Ej. Av. Cajamarca Cdra. 1 · Atención 24h"
        placeholderTextColor={colors.textMuted}
        value={form.detalle}
        onChangeText={(t) => setForm((p) => ({ ...p, detalle: t }))}
      />
    </>
  );
}
