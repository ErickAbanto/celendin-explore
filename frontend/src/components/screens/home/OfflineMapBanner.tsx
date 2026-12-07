import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSavedPlaces } from '../../store/SavedPlacesContext';
import type { ThemeColors } from '../../types/models';

export interface OfflineMapBannerProps {
  isEn: boolean;
  darkMode: boolean;
  colors: ThemeColors;
  compact?: boolean;
}

export default function OfflineMapBanner({
  isEn,
}: OfflineMapBannerProps) {
  const {
    offlineMapMeta,
    offlineMapDownloading,
    offlineMapProgress,
    openOfflineMap,
  } = useSavedPlaces();

  const isDownloaded = Boolean(offlineMapMeta?.downloaded);
  const sizeMb = offlineMapMeta
    ? (offlineMapMeta.downloadedBytes / (1024 * 1024)).toFixed(1)
    : null;

  const statusText =
    offlineMapDownloading && offlineMapProgress
      ? isEn
        ? `Downloading ${offlineMapProgress.completed}/${offlineMapProgress.total}...`
        : `Descargando ${offlineMapProgress.completed}/${offlineMapProgress.total}...`
      : isDownloaded
      ? isEn
        ? `Offline ready · ${offlineMapMeta?.radiusKm} km (${sizeMb} MB)`
        : `Sin internet · ${offlineMapMeta?.radiusKm} km (${sizeMb} MB)`
      : isEn
      ? 'Tap to download & navigate offline'
      : 'Toca para descargar y navegar';

  return (
    <Pressable
      onPress={() => openOfflineMap()}
      accessibilityRole="button"
      accessibilityLabel={
        isEn ? 'Download Offline Map' : 'Descargar Mapa Offline'
      }
      style={({ pressed }) => [
        styles.card,
        pressed && styles.cardPressed,
      ]}
    >
      <View style={styles.iconBox}>
        <Feather
          name={isDownloaded ? 'map' : 'download-cloud'}
          size={19}
          color={isDownloaded ? '#34D399' : '#2DD4BF'}
        />
      </View>

      <View style={styles.textCol}>
        <View style={styles.titleRow}>
          <Text style={styles.title} numberOfLines={1}>
            {isEn ? 'Offline Map' : 'Mapa Offline'}
          </Text>
          <View
            style={[
              styles.badge,
              isDownloaded ? styles.badgeReady : styles.badgePending,
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                isDownloaded ? styles.badgeTextReady : styles.badgeTextPending,
              ]}
            >
              {isDownloaded
                ? isEn
                  ? 'Offline OK'
                  : 'Listo'
                : isEn
                ? 'Download'
                : 'Descargar'}
            </Text>
          </View>
        </View>
        <Text style={styles.subtitle} numberOfLines={2}>
          {statusText}
        </Text>
      </View>

      <Feather name="chevron-right" size={18} color="#A7F3D0" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 12,
    backgroundColor: '#0E4B37',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.24)',
    paddingHorizontal: 14,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: 'rgba(5, 10, 8, 0.28)',
    borderWidth: 1,
    borderColor: 'rgba(45, 212, 191, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flex: 1,
    gap: 3,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    flex: 1,
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  badgeReady: {
    backgroundColor: 'rgba(52, 211, 153, 0.2)',
  },
  badgePending: {
    backgroundColor: 'rgba(245, 166, 35, 0.22)',
  },
  badgeText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  badgeTextReady: {
    color: '#6EE7B7',
  },
  badgeTextPending: {
    color: '#FCD34D',
  },
  subtitle: {
    color: 'rgba(236, 253, 245, 0.82)',
    fontSize: 11.5,
    lineHeight: 16,
  },
});
