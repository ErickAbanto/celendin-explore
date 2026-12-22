import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ThemeColors, WeatherData } from '../../types/models';
import { weatherModalStyles as styles } from './WeatherModal.styles';

interface WeatherMetricsGridProps {
  liveWeather: WeatherData;
  isEn: boolean;
  colors: ThemeColors;
}

export default function WeatherMetricsGrid({
  liveWeather,
  isEn,
  colors,
}: WeatherMetricsGridProps) {
  const metrics = [
    {
      icon: 'thermometer-outline' as const,
      color: colors.primaryLight,
      value: `${liveWeather.feelsLike}°C`,
      label: isEn ? 'Feels like' : 'Sensación',
    },
    {
      icon: 'rainy-outline' as const,
      color: '#38BDF8',
      value: `${liveWeather.rainProb}%`,
      label: isEn ? 'Rain prob.' : 'Prob. lluvia',
    },
    {
      icon: 'water-outline' as const,
      color: '#0284C7',
      value: `${liveWeather.humidity}%`,
      label: isEn ? 'Humidity' : 'Humedad',
    },
    {
      icon: 'speedometer-outline' as const,
      color: '#D97706',
      value: `${liveWeather.windspeed} km/h`,
      label: isEn ? 'Wind' : 'Viento',
    },
  ];

  return (
    <View style={styles.weatherGrid}>
      {metrics.map((item) => (
        <View
          key={item.label}
          style={[
            styles.weatherMetricItem,
            { backgroundColor: colors.cardAlt, borderColor: colors.border },
          ]}
        >
          <Ionicons name={item.icon} size={16} color={item.color} />
          <Text style={[styles.weatherMetricVal, { color: colors.text }]}>
            {item.value}
          </Text>
          <Text
            style={[styles.weatherMetricLbl, { color: colors.textSecondary }]}
          >
            {item.label}
          </Text>
        </View>
      ))}
    </View>
  );
}
