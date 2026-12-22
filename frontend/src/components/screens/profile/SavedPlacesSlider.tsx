import React, { memo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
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
import { savedPlacesSliderStyles as styles } from './SavedPlacesSlider.styles';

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
