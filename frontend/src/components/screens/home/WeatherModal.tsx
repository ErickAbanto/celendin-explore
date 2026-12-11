import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tr } from '../../constants/i18n';
import type { LanguageCode, ThemeColors, WeatherData } from '../../types/models';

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

          <View style={styles.weatherModalContent}>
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

            <View style={styles.weatherGrid}>
              <View
                style={[
                  styles.weatherMetricItem,
                  { backgroundColor: colors.cardAlt, borderColor: colors.border },
                ]}
              >
                <Ionicons
                  name="thermometer-outline"
                  size={16}
                  color={colors.primaryLight}
                />
                <Text style={[styles.weatherMetricVal, { color: colors.text }]}>
                  {liveWeather.feelsLike}°C
                </Text>
                <Text
                  style={[
                    styles.weatherMetricLbl,
                    { color: colors.textSecondary },
                  ]}
                >
                  {isEn ? 'Feels like' : 'Sensación'}
                </Text>
              </View>

              <View
                style={[
                  styles.weatherMetricItem,
                  { backgroundColor: colors.cardAlt, borderColor: colors.border },
                ]}
              >
                <Ionicons name="rainy-outline" size={16} color="#38BDF8" />
                <Text style={[styles.weatherMetricVal, { color: colors.text }]}>
                  {liveWeather.rainProb}%
                </Text>
                <Text
                  style={[
                    styles.weatherMetricLbl,
                    { color: colors.textSecondary },
                  ]}
                >
                  {isEn ? 'Rain prob.' : 'Prob. lluvia'}
                </Text>
              </View>

              <View
                style={[
                  styles.weatherMetricItem,
                  { backgroundColor: colors.cardAlt, borderColor: colors.border },
                ]}
              >
                <Ionicons name="water-outline" size={16} color="#0284C7" />
                <Text style={[styles.weatherMetricVal, { color: colors.text }]}>
                  {liveWeather.humidity}%
                </Text>
                <Text
                  style={[
                    styles.weatherMetricLbl,
                    { color: colors.textSecondary },
                  ]}
                >
                  {isEn ? 'Humidity' : 'Humedad'}
                </Text>
              </View>

              <View
                style={[
                  styles.weatherMetricItem,
                  { backgroundColor: colors.cardAlt, borderColor: colors.border },
                ]}
              >
                <Ionicons
                  name="speedometer-outline"
                  size={16}
                  color="#D97706"
                />
                <Text style={[styles.weatherMetricVal, { color: colors.text }]}>
                  {liveWeather.windspeed} km/h
                </Text>
                <Text
                  style={[
                    styles.weatherMetricLbl,
                    { color: colors.textSecondary },
                  ]}
                >
                  {isEn ? 'Wind' : 'Viento'}
                </Text>
              </View>
            </View>

            <Text style={[styles.weatherCoordsFoot, { color: colors.textMuted }]}>
              {liveWeather.usingUserLocation
                ? isEn
                  ? `GPS Active (${(liveWeather.latitude ?? -6.8659).toFixed(4)}, ${(liveWeather.longitude ?? -78.1449).toFixed(4)}) · Updated: ${liveWeather.updatedAt}`
                  : `Ubicación GPS activa (${(liveWeather.latitude ?? -6.8659).toFixed(4)}, ${(liveWeather.longitude ?? -78.1449).toFixed(4)}) · Actualizado: ${liveWeather.updatedAt}`
                : isEn
                ? `Celendín Province, Cajamarca (-6.8659, -78.1449) · 2,625 m a.s.l. · Updated: ${liveWeather.updatedAt}`
                : `Provincia de Celendín, Cajamarca (-6.8659, -78.1449) · 2,625 m s.n.m. · Actualizado: ${liveWeather.updatedAt}`}
            </Text>
          </View>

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

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.45)',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  modalCard: { borderRadius: 18, borderWidth: 1, padding: 18 },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  modalTitle: { fontSize: 16, fontWeight: '800' },
  weatherModalContent: { gap: 10 },
  weatherHeroBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  weatherHeroLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  weatherHeroTextWrap: { flex: 1, minWidth: 0 },
  weatherTempRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 10,
  },
  weatherHeroTemp: { fontSize: 24, fontWeight: '900', lineHeight: 26 },
  weatherHeroCondition: { fontSize: 13, fontWeight: '800', marginTop: 2 },
  weatherLiveBadge: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
    gap: 5,
  },
  weatherLiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  weatherLiveText: {
    color: '#059669',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  weatherDetailSub: { fontSize: 12.5, lineHeight: 18 },
  weatherGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  weatherMetricItem: {
    width: '48%',
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 9,
    paddingHorizontal: 10,
    alignItems: 'center',
    gap: 2,
  },
  weatherMetricVal: { fontSize: 14, fontWeight: '800' },
  weatherMetricLbl: { fontSize: 11 },
  weatherCoordsFoot: {
    fontSize: 11,
    lineHeight: 15,
    textAlign: 'center',
    marginTop: 2,
  },
  modalCloseBtn: {
    marginTop: 14,
    backgroundColor: '#0F5C41',
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  modalCloseBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
});
