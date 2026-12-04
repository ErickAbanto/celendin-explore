import React, { memo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tr } from '../../constants/i18n';
import { getPlaceImageSource } from '../../utils/images';
import { openGoogleMapsLocation } from '../../native/externalLinks';
import PlaceImage from '../../ui/PlaceImage';
import type { LanguageCode, PlaceDTO, ThemeColors } from '../../types/models';

export interface SavedPlacesSliderProps {
  savedPlaces: PlaceDTO[];
  cardWidth: number;
  isEn: boolean;
  darkMode: boolean;
  language: LanguageCode;
  colors: ThemeColors;
  onPressPlace: (place: PlaceDTO) => void;
}

function SavedPlacesSlider({
  savedPlaces,
  cardWidth,
  isEn,
  darkMode,
  language,
  colors,
  onPressPlace,
}: SavedPlacesSliderProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const savedCardStep = cardWidth + 12;

  const handleSavedScroll = (
    event: NativeSyntheticEvent<NativeScrollEvent>
  ) => {
    const x = event.nativeEvent.contentOffset.x || 0;
    const index = Math.round(x / savedCardStep);
    if (index !== activeSlide && index >= 0 && index < savedPlaces.length) {
      setActiveSlide(index);
    }
  };

  return (
    <View style={styles.savedSection}>
      <View style={styles.savedHeader}>
        <View style={styles.savedTitleRow}>
          <Ionicons name="heart" size={14} color="#E11D48" />
          <Text style={[styles.savedTitle, { color: colors.primaryLight }]}>
            {isEn ? 'MY SAVED PLACES' : 'MIS LUGARES GUARDADOS'}
          </Text>
        </View>

        {savedPlaces.length > 0 && (
          <View style={styles.dotsRow}>
            {savedPlaces.map((p, idx) => (
              <View
                key={p.id || p.nombre}
                style={[
                  styles.dot,
                  idx === activeSlide ? styles.dotActive : styles.dotInactive,
                ]}
              />
            ))}
          </View>
        )}
      </View>

      {savedPlaces.length === 0 ? (
        <View
          style={[
            styles.emptySavedCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text
            style={[styles.emptySavedText, { color: colors.textSecondary }]}
          >
            {isEn
              ? 'Save places from Home or Places to keep quick access here.'
              : 'Guarda destinos desde Inicio o Lugares para tener acceso rápido aquí.'}
          </Text>
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={savedCardStep}
          decelerationRate="fast"
          removeClippedSubviews={Platform.OS === 'android'}
          onMomentumScrollEnd={handleSavedScroll}
          contentContainerStyle={styles.savedCarouselContent}
        >
          {savedPlaces.map((place) => {
            const imgSource = getPlaceImageSource(place);
            return (
              <Pressable
                key={place.id || place.nombre}
                style={[
                  styles.savedCard,
                  {
                    width: cardWidth,
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                  },
                ]}
                onPress={() => onPressPlace(place)}
              >
                <View style={styles.savedThumbWrap}>
                  <PlaceImage
                    source={imgSource}
                    style={styles.savedThumb}
                    placeholderStyle={[
                      styles.savedThumb,
                      { backgroundColor: colors.primarySoft },
                    ]}
                    iconSize={22}
                    iconColor={colors.primaryLight}
                  />
                </View>

                <View style={styles.savedCenter}>
                  <View
                    style={[
                      styles.savedCatPill,
                      darkMode && { backgroundColor: '#3A2A0B' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.savedCatText,
                        darkMode && { color: '#FBBF24' },
                      ]}
                    >
                      {place.categoria || tr('Destino', language)}
                    </Text>
                  </View>
                  <Text
                    style={[styles.savedName, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {place.nombre}
                  </Text>
                  <View style={styles.savedMetaRow}>
                    <Ionicons
                      name="location-outline"
                      size={13}
                      color={colors.primaryLight}
                    />
                    <Text
                      style={[
                        styles.savedMetaText,
                        { color: colors.textSecondary },
                      ]}
                      numberOfLines={1}
                    >
                      {place.distanciaCorta || tr('Centro', language)} •{' '}
                      {place.precioTexto || tr('Libre', language)}
                    </Text>
                  </View>
                </View>

                <Pressable
                  style={styles.savedGoBtn}
                  onPress={() => openGoogleMapsLocation(place)}
                >
                  <Ionicons
                    name="paper-plane-outline"
                    size={17}
                    color="#FFFFFF"
                  />
                </Pressable>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

export default memo(SavedPlacesSlider);

const styles = StyleSheet.create({
  savedSection: { marginTop: 18 },
  savedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  savedTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  savedTitle: {
    color: '#0F5C41',
    fontSize: 12.5,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  dotsRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { height: 5, borderRadius: 3 },
  dotActive: { width: 18, backgroundColor: '#128C63' },
  dotInactive: { width: 5, backgroundColor: '#CBD5E1' },
  savedCarouselContent: { gap: 12 },
  savedCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  savedThumbWrap: {
    width: 68,
    height: 68,
    borderRadius: 14,
    overflow: 'hidden',
  },
  savedThumb: {
    width: 68,
    height: 68,
    borderRadius: 14,
    backgroundColor: '#E5E7EB',
  },
  savedCenter: { flex: 1 },
  savedCatPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#FEF3C7',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  savedCatText: { color: '#B45309', fontSize: 10.5, fontWeight: '800' },
  savedName: { fontSize: 14, fontWeight: '800', marginTop: 4 },
  savedMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  savedMetaText: { fontSize: 12, flex: 1 },
  savedGoBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#128C63',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptySavedCard: { borderRadius: 16, borderWidth: 1, padding: 16 },
  emptySavedText: { fontSize: 12.5, textAlign: 'center', lineHeight: 18 },
});
