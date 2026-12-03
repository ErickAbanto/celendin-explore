import React, { useEffect, useMemo, useState } from 'react';
import { Platform, ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MAX_REVIEWS_PER_ITEM } from '../constants/config';
import { getColors } from '../styles/theme';
import { useSavedPlaces } from '../store/SavedPlacesContext';
import { localizeDirectoryItem } from '../constants/i18n';
import { useReturnOrigin } from '../hooks/useReturnOrigin';
import { useScrollToHighlighted } from '../hooks/useScrollToHighlighted';
import { callPhoneNumber, openWhatsAppChat } from '../native/externalLinks';
import {
  normalizeCatalogTitle,
  placeToDirectoryItemDTO,
} from '../utils/crossCatalog';
import ScreenHeader from '../layout/ScreenHeader';
import CategoryChips, { type ChipItem } from '../ui/CategoryChips';
import DirectoryCard from './directory/DirectoryCard';
import RatingModal from './directory/RatingModal';
import type { DirectoryItemDTO, RootTabParamList } from '../types/models';

const DIRECTORY_CATEGORIES = [
  { key: 'Todos', labelEs: 'Todos', labelEn: 'All' },
  { key: 'Gastronomía', labelEs: 'Gastronomía', labelEn: 'Food' },
  { key: 'Restaurantes', labelEs: 'Restaurantes', labelEn: 'Restaurants' },
  { key: 'Pollerías', labelEs: 'Pollerías', labelEn: 'Grill & Chicken' },
  { key: 'Chocolaterías', labelEs: 'Chocolaterías', labelEn: 'Chocolate' },
  { key: 'Cafeterías', labelEs: 'Cafeterías', labelEn: 'Cafés' },
  { key: 'Artesanía', labelEs: 'Artesanía', labelEn: 'Crafts' },
  { key: 'Hoteles', labelEs: 'Hoteles', labelEn: 'Hotels' },
] as const;

type Props = BottomTabScreenProps<RootTabParamList, 'Directorio'>;

export default function PortfolioScreen({ route, navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { directoryItems, places, rateDirectoryItem, darkMode, language } =
    useSavedPlaces();

  const C = getColors(darkMode);
  const isEn = language === 'en';
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [ratingTarget, setRatingTarget] = useState<DirectoryItemDTO | null>(
    null
  );
  const [selectedStars, setSelectedStars] = useState(0);

  const { returnToTab, handleReturnOrigin } = useReturnOrigin(
    route,
    navigation
  );

  const filteredDirectory = useMemo(() => {
    let base: DirectoryItemDTO[];
    if (selectedCategory === 'Todos') {
      base = directoryItems;
    } else if (selectedCategory === 'Artesanía') {
      const ownArtesania = directoryItems.filter(
        (item) => item.categoria === 'Artesanía'
      );
      const seenIds = new Set(ownArtesania.map((d) => d.id));
      const seenNames = new Set(
        ownArtesania.map((d) => normalizeCatalogTitle(d.nombre))
      );
      const sharedFromPlaces = places
        .filter(
          (p) =>
            (p.categoria === 'Artesanía' ||
              p.categoriaFiltro === 'Artesanía') &&
            !seenIds.has(p.id) &&
            !seenNames.has(normalizeCatalogTitle(p.nombre))
        )
        .map(placeToDirectoryItemDTO);
      base = [...ownArtesania, ...sharedFromPlaces];
    } else {
      base = directoryItems.filter(
        (item) => item.categoria === selectedCategory
      );
    }
    return base.map((item) => localizeDirectoryItem(item, language));
  }, [selectedCategory, directoryItems, places, language]);

  const {
    scrollRef,
    setPendingTargetId,
    highlightedId,
    setHighlightedId,
    registerItemY,
    resetYMap,
    clearHighlight,
  } = useScrollToHighlighted([filteredDirectory]);

  useEffect(() => {
    const unsubBlur = navigation.addListener('blur', () => {
      clearHighlight();
      navigation.setParams({ returnTo: undefined });
    });
    return () => unsubBlur();
  }, [navigation, clearHighlight]);

  useEffect(() => {
    const targetId = route?.params?.targetDirectoryId;
    if (!targetId) return;

    const matchedItem = directoryItems.find(
      (d) => d.id === targetId || d._id === targetId
    );
    const rawCat = route?.params?.targetCategory || matchedItem?.categoria;
    const nextCat = DIRECTORY_CATEGORIES.some((c) => c.key === rawCat)
      ? rawCat || 'Todos'
      : 'Todos';
    const resolvedId = matchedItem?.id || targetId;

    if (nextCat !== selectedCategory) {
      resetYMap();
      setSelectedCategory(nextCat);
    }
    setPendingTargetId(resolvedId);
    setHighlightedId(resolvedId);

    navigation.setParams({
      targetDirectoryId: undefined,
      targetCategory: undefined,
      targetNonce: undefined,
    });
  }, [
    route?.params?.targetDirectoryId,
    route?.params?.targetCategory,
    route?.params?.targetNonce,
    directoryItems,
    selectedCategory,
    navigation,
    resetYMap,
    setPendingTargetId,
    setHighlightedId,
  ]);

  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 4 : 16
  );

  const chipItems = useMemo<ChipItem[]>(
    () =>
      DIRECTORY_CATEGORIES.map((c) => ({
        key: c.key,
        label: isEn ? c.labelEn : c.labelEs,
      })),
    [isEn]
  );

  const handleCall = (item: DirectoryItemDTO) => {
    void callPhoneNumber(
      item.telefono,
      item.nombre,
      `${isEn ? 'Phone' : 'Tel'}: ${item.telefono}`
    );
  };

  const handleWhatsApp = (item: DirectoryItemDTO) => {
    void openWhatsAppChat(
      item.whatsapp,
      isEn
        ? `Hello ${item.nombre}, I'm contacting you from the Celendín Explore app.`
        : `Hola ${item.nombre}, consulto desde la app Celendín Explore.`
    );
  };

  const submitDirectoryRating = async (stars: number) => {
    if (!ratingTarget) return;
    if ((ratingTarget.resenasCount ?? 0) >= MAX_REVIEWS_PER_ITEM) return;
    setSelectedStars(stars);
    await rateDirectoryItem(ratingTarget.id, stars);

    setTimeout(() => {
      setRatingTarget(null);
      setSelectedStars(0);
    }, 250);
  };

  return (
    <View style={[styles.container, { backgroundColor: C.background }]}>
      <StatusBar barStyle="light-content" />

      <ScreenHeader
        topInset={topInset}
        title={isEn ? 'Directory' : 'Directorio'}
        returnToTab={returnToTab}
        onReturn={handleReturnOrigin}
        colors={C}
      >
        <CategoryChips
          items={chipItems}
          selectedKey={selectedCategory}
          onSelect={(catKey) => {
            if (catKey !== selectedCategory) resetYMap();
            clearHighlight();
            setSelectedCategory(catKey);
          }}
          colors={C}
        />
      </ScreenHeader>

      <ScrollView
        ref={scrollRef}
        style={styles.listScroll}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {filteredDirectory.map((item) => (
          <DirectoryCard
            key={item.id}
            item={item}
            isHighlighted={highlightedId === item.id}
            isEn={isEn}
            colors={C}
            onLayout={(e) => registerItemY(item.id, e.nativeEvent.layout.y)}
            onPressRate={(target) => {
              setSelectedStars(0);
              setRatingTarget(target);
            }}
            onCall={handleCall}
            onWhatsApp={handleWhatsApp}
          />
        ))}
      </ScrollView>

      <RatingModal
        target={ratingTarget}
        selectedStars={selectedStars}
        isEn={isEn}
        colors={C}
        onSelectStar={(star) => {
          void submitDirectoryRating(star);
        }}
        onClose={() => setRatingTarget(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  listScroll: { flex: 1 },
  listContent: { padding: 16, paddingBottom: 24, gap: 14 },
});
