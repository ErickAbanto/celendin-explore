import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { tr } from '../../../constants/i18n';
import StarRatingRow from '../../../ui/StarRatingRow';
import type { LanguageCode, PlaceDTO, ThemeColors } from '../../../types/models';

export interface PlaceMetricsStripProps {
  place: PlaceDTO;
  isEn: boolean;
  language: LanguageCode;
  colors: ThemeColors;
}

export default function PlaceMetricsStrip({
  place,
  isEn,
  language,
  colors,
}: PlaceMetricsStripProps) {
  return (
    <View
      style={[
        styles.metricsStrip,
        { backgroundColor: colors.background, borderBottomColor: colors.border },
      ]}
    >
      <View
        style={[
          styles.metricCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <StarRatingRow
          rating={place.rating}
          size={11}
          activeColor="#F5A623"
          mutedColor={colors.textMuted}
          textColor={colors.text}
          textStyle={styles.metricRatingText}
        />
        <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
          {isEn ? 'Rating' : 'Calificación'}
        </Text>
      </View>

      <View
        style={[
          styles.metricCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.metricValue, { color: colors.primaryLight }]}>
          {place.distanciaCorta || tr('Centro', language)}
        </Text>
        <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
          {isEn ? 'Distance' : 'Distancia'}
        </Text>
      </View>

      <View
        style={[
          styles.metricCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.metricValue, { color: '#D97706' }]}>
          {place.precioTexto || tr('Libre', language)}
        </Text>
        <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
          {isEn ? 'Entry' : 'Entrada'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  metricsStrip: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
  },
  metricCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 8,
    alignItems: 'center',
  },
  metricRatingText: { fontSize: 13, fontWeight: '800', marginLeft: 2 },
  metricValue: { fontSize: 13, fontWeight: '800' },
  metricLabel: { fontSize: 10.5, marginTop: 2 },
});
