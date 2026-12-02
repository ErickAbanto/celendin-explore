import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getPlaceImageSource } from '../../utils/images';
import PlaceImage from '../../ui/PlaceImage';
import type { PlaceDTO, ThemeColors } from '../../types/models';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SAVED_CARD_WIDTH = Math.min(SCREEN_WIDTH - 36, 370);
const SAVED_CARD_GAP = 12;

export interface SavedCarouselProps {
  items: PlaceDTO[];
  isEn: boolean;
  colors: ThemeColors;
}

export default function SavedCarousel({
  items,
  isEn,
  colors,
}: SavedCarouselProps) {
  const [activeSavedIndex, setActiveSavedIndex] = useState(0);
  const savedTranslateX = useRef(new Animated.Value(0)).current;
  const savedStepRef = useRef(0);

  const showSavedSection = items.length > 0;

  const savedLoopItems = useMemo(() => {
    if (items.length <= 1) return items;
    return [...items, items[0]];
  }, [items]);

  useEffect(() => {
    const total = items.length;
    savedStepRef.current = 0;
    savedTranslateX.setValue(0);
    setActiveSavedIndex(0);

    if (!showSavedSection || total <= 1) return undefined;

    const stepWidth = SAVED_CARD_WIDTH + SAVED_CARD_GAP;
    const interval = setInterval(() => {
      const nextStep = savedStepRef.current + 1;
      savedStepRef.current = nextStep;
      setActiveSavedIndex(nextStep % total);

      Animated.timing(savedTranslateX, {
        toValue: -nextStep * stepWidth,
        duration: 850,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished && nextStep >= total) {
          savedStepRef.current = 0;
          savedTranslateX.setValue(0);
        }
      });
    }, 4000);

    return () => clearInterval(interval);
  }, [showSavedSection, items, savedTranslateX]);

  if (!showSavedSection) return null;

  return (
    <View style={styles.sectionBlock}>
      <View style={styles.savedSectionHeader}>
        <Text style={[styles.sectionTitleText, { color: colors.text }]}>
          {isEn ? 'My Favorite Places' : 'Mis Lugares Favoritos'}
        </Text>
        <View style={styles.dotsRow}>
          {items.map((item, idx) => (
            <View
              key={item.id}
              style={[
                styles.dot,
                idx === activeSavedIndex && styles.dotActive,
              ]}
            />
          ))}
        </View>
      </View>

      <View style={styles.savedViewport} pointerEvents="none">
        <Animated.View
          style={[
            styles.savedCarouselTrack,
            { transform: [{ translateX: savedTranslateX }] },
          ]}
        >
          {savedLoopItems.map((item, idx) => {
            const imgSource = getPlaceImageSource(item);
            return (
              <View
                key={`${item.id}-loop-${idx}`}
                style={[
                  styles.savedHeroCard,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <View style={styles.savedThumbWrap}>
                  <PlaceImage
                    source={imgSource}
                    style={styles.savedThumbImg}
                    placeholderStyle={[
                      styles.savedThumbImg,
                      { backgroundColor: colors.primarySoft },
                    ]}
                    iconSize={22}
                    iconColor={colors.primaryLight}
                  />
                </View>

                <View style={styles.savedCardContent}>
                  <View style={styles.savedTopMetaRow}>
                    <Text
                      style={[
                        styles.savedCatLabel,
                        { color: colors.primaryLight },
                      ]}
                    >
                      {item.categoria}
                    </Text>
                    <Ionicons name="heart" size={16} color="#EC2D5B" />
                  </View>

                  <Text
                    style={[styles.savedCardTitle, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {item.nombre}
                  </Text>

                  <Text
                    style={[
                      styles.savedDistText,
                      { color: colors.textSecondary },
                    ]}
                    numberOfLines={1}
                  >
                    {item.direccionCorta || item.ubicacion} •{' '}
                    {item.distanciaCorta}
                  </Text>
                </View>
              </View>
            );
          })}
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionBlock: { marginTop: 16 },
  savedSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    marginBottom: 10,
  },
  sectionTitleText: { fontSize: 16.5, fontWeight: '800', letterSpacing: -0.3 },
  dotsRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#CBD5E1' },
  dotActive: { width: 16, backgroundColor: '#0F5C41' },
  savedViewport: { width: '100%', overflow: 'hidden', paddingHorizontal: 18 },
  savedCarouselTrack: { flexDirection: 'row', gap: SAVED_CARD_GAP },
  savedHeroCard: {
    width: SAVED_CARD_WIDTH,
    borderRadius: 18,
    borderWidth: 1,
    padding: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  savedThumbWrap: {
    width: 84,
    height: 84,
    borderRadius: 14,
    overflow: 'hidden',
  },
  savedThumbImg: {
    width: 84,
    height: 84,
    borderRadius: 14,
    backgroundColor: '#E5E7EB',
  },
  savedCardContent: { flex: 1, justifyContent: 'space-between', gap: 4 },
  savedTopMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  savedCatLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  savedCardTitle: { fontSize: 15.5, fontWeight: '800' },
  savedDistText: { flex: 1, fontSize: 12 },
});
