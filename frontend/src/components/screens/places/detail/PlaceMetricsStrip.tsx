import React from 'react';
import { Text, View } from 'react-native';
import { tr } from '../../../constants/i18n';
import StarRatingRow from '../../../ui/StarRatingRow';
import type { LanguageCode, PlaceDTO, ThemeColors } from '../../../types/models';
import { placeMetricsStripStyles as styles } from './PlaceMetricsStrip.styles';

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
