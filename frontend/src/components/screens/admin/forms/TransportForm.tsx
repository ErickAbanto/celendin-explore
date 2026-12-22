import React, { type Dispatch, type SetStateAction } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { TRANSPORT_TYPES } from '../../../constants/adminDefaults';
import type { BusFormState, ThemeColors } from '../../../types/models';
import { transportFormStyles as styles } from './TransportForm.styles';

export interface TransportFormProps {
  form: BusFormState;
  setForm: Dispatch<SetStateAction<BusFormState>>;
  colors: ThemeColors;
}

export default function TransportForm({
  form,
  setForm,
  colors,
}: TransportFormProps) {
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
        Tipo de transporte
      </Text>
      <View style={styles.chipsRow}>
        {TRANSPORT_TYPES.map((t) => {
          const active = (form.tipo || 'buses') === t.key;
          return (
            <Pressable
              key={t.key}
              style={[
                styles.catChip,
                active
                  ? styles.catChipActive
                  : { backgroundColor: colors.card, borderColor: colors.border },
              ]}
              onPress={() => setForm((p) => ({ ...p, tipo: t.key }))}
            >
              <Text
                style={[
                  styles.catChipText,
                  { color: active ? '#FFFFFF' : colors.text },
                ]}
              >
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
        Nombre de la Agencia / Ruta *
      </Text>
      <TextInput
        style={inputStyle}
        placeholder="Ej. Transportes Palacios"
        placeholderTextColor={colors.textMuted}
        value={form.empresa}
        onChangeText={(t) => setForm((p) => ({ ...p, empresa: t }))}
      />

      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
        Ruta de viaje *
      </Text>
      <TextInput
        style={inputStyle}
        placeholder="Ej. Celendín ↔ Cajamarca"
        placeholderTextColor={colors.textMuted}
        value={form.ruta}
        onChangeText={(t) => setForm((p) => ({ ...p, ruta: t }))}
      />

      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
        Dirección de Agencia / Terminal *
      </Text>
      <TextInput
        style={inputStyle}
        placeholder="Ej. Jr. Pardo 462, Celendín"
        placeholderTextColor={colors.textMuted}
        value={form.terminal}
        onChangeText={(t) => setForm((p) => ({ ...p, terminal: t }))}
      />
    </>
  );
}
