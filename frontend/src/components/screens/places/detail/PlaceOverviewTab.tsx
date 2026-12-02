import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tr } from '../../../constants/i18n';
import type { LanguageCode, PlaceDTO, ThemeColors } from '../../../types/models';

export interface PlaceOverviewTabProps {
  place: PlaceDTO;
  isEn: boolean;
  language: LanguageCode;
  colors: ThemeColors;
}

export default function PlaceOverviewTab({
  place,
  isEn,
  language,
  colors,
}: PlaceOverviewTabProps) {
  const defaultHorario = '8:00 am – 5:00 pm';
  const defaultLlevar = tr('Calzado cómodo, agua y cámara.', language);

  return (
    <View style={styles.sectionGap}>
      <Text style={[styles.descText, { color: colors.text }]}>{place.desc}</Text>

      <View
        style={[
          styles.infoBox,
          { backgroundColor: colors.cardAlt, borderColor: colors.border },
        ]}
      >
        <View style={styles.infoRow}>
          <Ionicons
            name="location-outline"
            size={16}
            color={colors.primaryLight}
          />
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            {place.ubicacion}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Ionicons name="time-outline" size={16} color="#D97706" />
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            {place.horario || defaultHorario}
          </Text>
        </View>

        {!!place.tiempoEstimado && place.tiempoEstimado !== place.horario && (
          <View style={styles.infoRow}>
            <Ionicons
              name="hourglass-outline"
              size={16}
              color={colors.primaryLight}
            />
            <Text style={[styles.infoText, { color: colors.textSecondary }]}>
              {isEn ? 'Estimated time: ' : 'Tiempo estimado: '}
              {place.tiempoEstimado}
            </Text>
          </View>
        )}

        {!!place.altitudTexto && (
          <View style={styles.infoRow}>
            <Ionicons name="trending-up-outline" size={16} color="#D97706" />
            <Text style={[styles.infoText, { color: colors.textSecondary }]}>
              {isEn ? 'Altitude: ' : 'Altitud: '}
              {place.altitudTexto}
            </Text>
          </View>
        )}

        <View style={styles.infoRow}>
          <Ionicons
            name="bag-handle-outline"
            size={16}
            color={colors.primaryLight}
          />
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            {place.tips?.llevar || defaultLlevar}
          </Text>
        </View>

        {!!place.tips?.mejorHorario &&
          place.tips.mejorHorario !== place.horario && (
            <View style={styles.infoRow}>
              <Ionicons name="sunny-outline" size={16} color="#D97706" />
              <Text style={[styles.infoText, { color: colors.textSecondary }]}>
                {isEn ? 'Best time: ' : 'Mejor horario: '}
                {place.tips.mejorHorario}
              </Text>
            </View>
          )}

        {!!place.tips?.dificultad && (
          <View style={styles.infoRow}>
            <Ionicons
              name="walk-outline"
              size={16}
              color={colors.primaryLight}
            />
            <Text style={[styles.infoText, { color: colors.textSecondary }]}>
              {isEn ? 'Difficulty: ' : 'Dificultad: '}
              {place.tips.dificultad}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionGap: { gap: 12 },
  descText: { fontSize: 14, lineHeight: 21 },
  infoBox: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 10 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  infoText: { flex: 1, fontSize: 13, lineHeight: 18 },
});
