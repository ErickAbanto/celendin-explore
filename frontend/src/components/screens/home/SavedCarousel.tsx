import React, {
  memo,
  type ComponentRef,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Dimensions,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getPlaceImageSource } from '../../utils/images';
import PlaceImage from '../../ui/PlaceImage';
import type { PlaceDTO, ThemeColors } from '../../types/models';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SAVED_CARD_WIDTH = Math.min(SCREEN_WIDTH - 36, 370);
const SAVED_CARD_GAP = 12;
const STEP_WIDTH = SAVED_CARD_WIDTH + SAVED_CARD_GAP;

export interface SavedCarouselProps {
  items: PlaceDTO[];
  isEn: boolean;
  colors: ThemeColors;
  onPressPlace?: (place: PlaceDTO) => void;
}

function SavedCarousel({
  items,
  isEn,
  colors,
  onPressPlace,
}: SavedCarouselProps) {
  const [activeSavedIndex, setActiveSavedIndex] = useState(0);
  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const currentIndexRef = useRef(0);
  const isDraggingRef = useRef(false);
  const lastInteractionAtRef = useRef(0);
  const wrapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showSavedSection = items.length > 0;

  const loopItems = useMemo(() => {
    if (items.length <= 1) return items;
    return [...items, items[0]];
  }, [items]);

  useEffect(() => {
    const total = items.length;
    if (total === 0) {
      currentIndexRef.current = 0;
      setActiveSavedIndex(0);
      return undefined;
    }

    if (currentIndexRef.current >= total) {
      currentIndexRef.current = 0;
      setActiveSavedIndex(0);
      scrollRef.current?.scrollTo({ x: 0, animated: false });
    }

    if (!showSavedSection || total <= 1) return undefined;

    const interval = setInterval(() => {
      if (
        isDraggingRef.current ||
        Date.now() - lastInteractionAtRef.current < 3000
      ) {
        return;
      }

      const nextStep = currentIndexRef.current + 1;
      if (nextStep >= total) {
        // Desliza hacia adelante al clon de la primera tarjeta y luego reposiciona sin salto
        currentIndexRef.current = 0;
        setActiveSavedIndex(0);
        scrollRef.current?.scrollTo({
          x: total * STEP_WIDTH,
          animated: true,
        });
        if (wrapTimerRef.current) clearTimeout(wrapTimerRef.current);
        wrapTimerRef.current = setTimeout(() => {
          if (!isDraggingRef.current) {
            scrollRef.current?.scrollTo({ x: 0, animated: false });
          }
        }, 450);
      } else {
        currentIndexRef.current = nextStep;
        setActiveSavedIndex(nextStep);
        scrollRef.current?.scrollTo({
          x: nextStep * STEP_WIDTH,
          animated: true,
        });
      }
    }, 3000);

    return () => {
      clearInterval(interval);
      if (wrapTimerRef.current) clearTimeout(wrapTimerRef.current);
    };
  }, [showSavedSection, items.length]);

  const handleUserScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const total = items.length;
    if (total === 0) return;

    const x = e.nativeEvent.contentOffset.x;
    const rawIdx = Math.max(0, Math.round(x / STEP_WIDTH));

    if (total > 1 && rawIdx >= total) {
      currentIndexRef.current = 0;
      setActiveSavedIndex(0);
      scrollRef.current?.scrollTo({ x: 0, animated: false });
    } else {
      const clamped = Math.min(total - 1, rawIdx);
      currentIndexRef.current = clamped;
      setActiveSavedIndex(clamped);
    }

    isDraggingRef.current = false;
    lastInteractionAtRef.current = Date.now();
  };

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

      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={STEP_WIDTH}
        disableIntervalMomentum
        decelerationRate="fast"
        snapToAlignment="start"
        bounces={false}
        overScrollMode="never"
        removeClippedSubviews={Platform.OS === 'android'}
        contentContainerStyle={styles.savedCarouselContent}
        onScrollBeginDrag={() => {
          if (wrapTimerRef.current) clearTimeout(wrapTimerRef.current);
          isDraggingRef.current = true;
          lastInteractionAtRef.current = Date.now();
        }}
        onScrollEndDrag={handleUserScrollEnd}
        onMomentumScrollEnd={handleUserScrollEnd}
      >
        {loopItems.map((item, idx) => {
          const imgSource = getPlaceImageSource(item);
          return (
            <View
              key={`${item.id}-${idx}`}
              style={[
                styles.savedHeroCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <TouchableOpacity
                activeOpacity={0.9}
                style={styles.savedThumbWrap}
                onPress={() => onPressPlace?.(item)}
              >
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
              </TouchableOpacity>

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
      </ScrollView>
    </View>
  );
}

export default memo(SavedCarousel);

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
  savedCarouselContent: {
    paddingHorizontal: 18,
    gap: SAVED_CARD_GAP,
  },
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
