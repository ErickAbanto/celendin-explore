import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tr } from '../../constants/i18n';
import type { LanguageCode, ThemeColors, WeatherData } from '../../types/models';

export interface HomeHeaderProps {
  isEn: boolean;
  darkMode: boolean;
  colors: ThemeColors;
  language: LanguageCode;
  liveWeather: WeatherData;
  searchQuery: string;
  onChangeSearch: (q: string) => void;
  onSecretTap: () => void;
  onPressWeather: () => void;
  onPressSafety: () => void;
}

export default function HomeHeader({
  isEn,
  darkMode,
  colors,
  language,
  liveWeather,
  searchQuery,
  onChangeSearch,
  onSecretTap,
  onPressWeather,
  onPressSafety,
}: HomeHeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.headerTopRow}>
        <Pressable
          style={styles.greetingCol}
          onPress={onSecretTap}
          hitSlop={8}
        >
          <View style={styles.locationRow}>
            <Ionicons name="location" size={13} color="#D9E86F" />
            <Text style={styles.locationText}>Celendín, Cajamarca</Text>
          </View>
          <Text style={styles.greetingTitle}>
            {isEn ? 'Explore Celendín' : 'Explora Celendín'}
          </Text>
        </Pressable>

        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.weatherPill}
            activeOpacity={0.85}
            onPress={onPressWeather}
          >
            <Ionicons
              name={liveWeather.icon}
              size={17}
              color={liveWeather.iconColor || '#FBBF24'}
            />
            <View style={styles.weatherTextWrap}>
              <Text style={styles.weatherTemp}>
                {liveWeather.isPending ? '--°' : `${liveWeather.temp}°C`}
              </Text>
              <Text style={styles.weatherDesc} numberOfLines={1}>
                {liveWeather.isPending
                  ? isEn
                    ? 'Locating...'
                    : 'Ubicando...'
                  : tr(liveWeather.desc, language)}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.circleActionBtn}
            activeOpacity={0.85}
            onPress={onPressSafety}
          >
            <Ionicons
              name="shield-checkmark-outline"
              size={17}
              color="#E5E7EB"
            />
          </TouchableOpacity>
        </View>
      </View>

      <View
        style={[
          styles.searchBar,
          { backgroundColor: darkMode ? colors.cardAlt : '#FFFFFF' },
        ]}
      >
        <Ionicons name="search-outline" size={18} color="#9CA3AF" />
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          placeholder={
            isEn
              ? 'Search waterfalls, hats, chocolate...'
              : 'Buscar cataratas, sombrero, chocolate...'
          }
          placeholderTextColor="#9CA3AF"
          value={searchQuery}
          onChangeText={onChangeSearch}
          returnKeyType="search"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => onChangeSearch('')}>
            <Ionicons name="close-circle" size={18} color="#9CA3AF" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: '#0F5C41',
    paddingTop: 10,
    paddingHorizontal: 18,
    paddingBottom: 18,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greetingCol: { flex: 1, paddingRight: 8 },
  locationRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 3 },
  locationText: { color: '#D9E86F', fontSize: 12, fontWeight: '600', marginLeft: 4 },
  greetingTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  weatherPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.13)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  weatherTextWrap: { marginLeft: 6 },
  weatherTemp: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '800', lineHeight: 14 },
  weatherDesc: { color: 'rgba(255, 255, 255, 0.82)', fontSize: 10, lineHeight: 12 },
  circleActionBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.13)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBar: {
    marginTop: 14,
    height: 44,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 13,
    color: '#111827',
    paddingVertical: 0,
  },
});
