import React from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tr } from '../../constants/i18n';
import type { LanguageCode, ThemeColors, WeatherData } from '../../types/models';

const SHORT_DAYS_ES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const SHORT_DAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatForecastDayLabel(dateStr: string, index: number, isEn: boolean): string {
  if (index === 0) return isEn ? 'Today' : 'Hoy';
  if (index === 1) return isEn ? 'Tomorrow' : 'Mañana';
  const parts = String(dateStr || '').split('-').map(Number);
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    const list = isEn ? SHORT_DAYS_EN : SHORT_DAYS_ES;
    return list[dt.getDay()] || dateStr;
  }
  return dateStr || `+${index}d`;
}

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

            {Array.isArray(liveWeather.forecast) &&
              liveWeather.forecast.length > 0 && (
                <View
                  style={[
                    styles.forecastCard,
                    {
                      backgroundColor: colors.cardAlt,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.forecastTitle,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {isEn ? '5-day forecast' : 'Pronóstico de 5 días'}
                  </Text>
                  {liveWeather.forecast.map((day, idx) => (
                    <View
                      key={`${day.date}-${idx}`}
                      style={[
                        styles.forecastRow,
                        idx < (liveWeather.forecast?.length ?? 0) - 1 && {
                          borderBottomWidth: StyleSheet.hairlineWidth,
                          borderBottomColor: colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[styles.forecastDay, { color: colors.text }]}
                      >
                        {formatForecastDayLabel(day.date, idx, isEn)}
                      </Text>
                      <Ionicons
                        name={day.icon}
                        size={18}
                        color={day.iconColor || '#F59E0B'}
                      />
                      <Text
                        style={[
                          styles.forecastTemps,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {day.tempMin}° /{' '}
                        <Text
                          style={[
                            styles.forecastTempMax,
                            { color: colors.text },
                          ]}
                        >
                          {day.tempMax}°
                        </Text>
                      </Text>
                    </View>
                  ))}
                </View>
              )}

            <Text style={[styles.weatherCoordsFoot, { color: colors.textMuted }]}>
              {liveWeather.usingUserLocation
                ? isEn
                  ? `GPS Active (${(liveWeather.latitude ?? -6.8659).toFixed(4)}, ${(liveWeather.longitude ?? -78.1449).toFixed(4)}) · Updated: ${liveWeather.updatedAt}`
                  : `Ubicación GPS activa (${(liveWeather.latitude ?? -6.8659).toFixed(4)}, ${(liveWeather.longitude ?? -78.1449).toFixed(4)}) · Actualizado: ${liveWeather.updatedAt}`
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

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.45)',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  modalCard: { borderRadius: 18, borderWidth: 1, padding: 18, maxHeight: '86%' },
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
  forecastCard: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 2,
  },
  forecastTitle: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 4,
  },
  forecastRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  forecastDay: {
    width: 72,
    fontSize: 13,
    fontWeight: '700',
  },
  forecastTemps: {
    width: 72,
    textAlign: 'right',
    fontSize: 13,
    fontWeight: '600',
  },
  forecastTempMax: {
    fontWeight: '800',
  },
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
