import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ThemeColors, WeatherForecastDay } from '../../types/models';
import { weatherModalStyles as styles } from './WeatherModal.styles';

const SHORT_DAYS_ES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const SHORT_DAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatForecastDayLabel(
  dateStr: string,
  index: number,
  isEn: boolean
): string {
  if (index === 0) return isEn ? 'Today' : 'Hoy';
  if (index === 1) return isEn ? 'Tomorrow' : 'Mañana';
  const parts = String(dateStr || '')
    .split('-')
    .map(Number);
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    const list = isEn ? SHORT_DAYS_EN : SHORT_DAYS_ES;
    return list[dt.getDay()] || dateStr;
  }
  return dateStr || `+${index}d`;
}

export interface WeatherForecastCardProps {
  forecast: WeatherForecastDay[];
  isEn: boolean;
  colors: ThemeColors;
}

export default function WeatherForecastCard({
  forecast,
  isEn,
  colors,
}: WeatherForecastCardProps) {
  if (!Array.isArray(forecast) || forecast.length === 0) return null;

  return (
    <View
      style={[
        styles.forecastCard,
        { backgroundColor: colors.cardAlt, borderColor: colors.border },
      ]}
    >
      <Text style={[styles.forecastTitle, { color: colors.textSecondary }]}>
        {isEn ? '5-day forecast' : 'Pronóstico de 5 días'}
      </Text>
      {forecast.map((day, idx) => (
        <View
          key={`${day.date}-${idx}`}
          style={[
            styles.forecastRow,
            idx < forecast.length - 1 && {
              borderBottomWidth: StyleSheet.hairlineWidth,
              borderBottomColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.forecastDay, { color: colors.text }]}>
            {formatForecastDayLabel(day.date, idx, isEn)}
          </Text>
          <Ionicons
            name={day.icon}
            size={18}
            color={day.iconColor || '#F59E0B'}
          />
          <Text style={[styles.forecastTemps, { color: colors.textSecondary }]}>
            {day.tempMin}° /{' '}
            <Text style={[styles.forecastTempMax, { color: colors.text }]}>
              {day.tempMax}°
            </Text>
          </Text>
        </View>
      ))}
    </View>
  );
}
