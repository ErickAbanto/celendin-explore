import React from 'react';
import {
  Modal,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tr } from '../../constants/i18n';
import type { LanguageCode, ThemeColors, WeatherData } from '../../types/models';
import WeatherForecastCard from './WeatherForecastCard';
import WeatherMetricsGrid from './WeatherMetricsGrid';
import { weatherModalStyles as styles } from './WeatherModal.styles';

export interface WeatherModalProps {
  visible: boolean;
  liveWeather: WeatherData;
  isEn: boolean;
  language: LanguageCode;
  colors: ThemeColors;
  onClose: () => void;
}

export default function WeatherModal({
  visible,
  liveWeather,
  isEn,
  language,
  colors,
  onClose,
}: WeatherModalProps) {
  const latStr = (liveWeather.latitude ?? -6.8659).toFixed(4);
  const lngStr = (liveWeather.longitude ?? -78.1449).toFixed(4);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalBackdrop}>
        <View
          style={[
            styles.modalCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {liveWeather.usingUserLocation
                ? isEn
                  ? `Weather · ${liveWeather.locationLabel || 'Your location'}`
                  : `Clima · ${liveWeather.locationLabel || 'Tu ubicación'}`
                : isEn
                ? 'Weather in Celendín'
                : 'Clima en Celendín'}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={22} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.weatherModalContent}
          >
            <View
              style={[
                styles.weatherHeroBox,
                { backgroundColor: colors.cardAlt, borderColor: colors.border },
              ]}
            >
              <View style={styles.weatherHeroLeft}>
                <Ionicons
                  name={liveWeather.icon}
                  size={36}
                  color={liveWeather.iconColor || '#F59E0B'}
                />
                <View style={styles.weatherHeroTextWrap}>
                  <View style={styles.weatherTempRow}>
                    <Text style={[styles.weatherHeroTemp, { color: colors.text }]}>
                      {liveWeather.isPending ? '--°' : `${liveWeather.temp}°C`}
                    </Text>
                    <View style={styles.weatherLiveBadge}>
                      <View style={styles.weatherLiveDot} />
                      <Text style={styles.weatherLiveText}>
                        {isEn ? 'LIVE' : 'EN VIVO'}
                      </Text>
                    </View>
                  </View>
                  <Text
                    style={[
                      styles.weatherHeroCondition,
                      { color: colors.primaryLight },
                    ]}
                  >
                    {liveWeather.isPending
                      ? isEn
                        ? 'Getting your location...'
                        : 'Obteniendo tu ubicación...'
                      : `${tr(liveWeather.desc, language)} · ${liveWeather.tempMax}°/${liveWeather.tempMin}°`}
                  </Text>
                </View>
              </View>
            </View>

            <Text
              style={[styles.weatherDetailSub, { color: colors.textSecondary }]}
            >
              {isEn ? liveWeather.detailEn : liveWeather.detailEs}
            </Text>

            <WeatherMetricsGrid
              liveWeather={liveWeather}
              isEn={isEn}
              colors={colors}
            />

            {Array.isArray(liveWeather.forecast) &&
              liveWeather.forecast.length > 0 && (
                <WeatherForecastCard
                  forecast={liveWeather.forecast}
                  isEn={isEn}
                  colors={colors}
                />
              )}

            <Text style={[styles.weatherCoordsFoot, { color: colors.textMuted }]}>
              {liveWeather.usingUserLocation
                ? isEn
                  ? `GPS Active (${latStr}, ${lngStr}) · Updated: ${liveWeather.updatedAt}`
                  : `Ubicación GPS activa (${latStr}, ${lngStr}) · Actualizado: ${liveWeather.updatedAt}`
                : isEn
                ? `Celendín Province, Cajamarca (-6.8659, -78.1449) · 2,625 m a.s.l. · Updated: ${liveWeather.updatedAt}`
                : `Provincia de Celendín, Cajamarca (-6.8659, -78.1449) · 2,625 m s.n.m. · Actualizado: ${liveWeather.updatedAt}`}
            </Text>
          </ScrollView>

          <TouchableOpacity style={styles.modalCloseBtn} onPress={onClose}>
            <Text style={styles.modalCloseBtnText}>
              {isEn ? 'Close' : 'Cerrar'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
