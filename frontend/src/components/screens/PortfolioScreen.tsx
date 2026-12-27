import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Platform,
  RefreshControl,
  StatusBar,
  View,
  type ListRenderItemInfo,
} from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MAX_REVIEWS_PER_ITEM } from '../constants/config';
import { MONETIZATION_CONFIG } from '../constants/monetization';
import { COLORS, getColors } from '../styles/theme';
import { useSavedPlaces } from '../store/SavedPlacesContext';
import { localizeDirectoryItem } from '../constants/i18n';
import { matchesPlaceCategory } from '../utils/search';
import { useReturnOrigin } from '../hooks/useReturnOrigin';
import { useFlatListScrollToHighlighted } from '../hooks/useScrollToHighlighted';
import { callPhoneNumber, openWhatsAppChat } from '../native/externalLinks';
import ScreenHeader from '../layout/ScreenHeader';
import CategoryChips, { type ChipItem } from '../ui/CategoryChips';
import MonetizationSlot from '../ui/MonetizationSlot';
import DirectoryCard from './directory/DirectoryCard';
import RatingModal from './directory/RatingModal';
import type { DirectoryItemDTO, RootTabParamList } from '../types/models';
import { portfolioScreenStyles as styles } from './PortfolioScreen.styles';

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
  const {
    directoryItems,
    refreshing,
    syncPlaces,
    rateDirectoryItem,
    darkMode,
    language,
  } = useSavedPlaces();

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
    const base =
      selectedCategory === 'Todos'
        ? directoryItems
        : directoryItems.filter((item) =>
            matchesPlaceCategory(item, selectedCategory)
          );
    const localized = base.map((item) => localizeDirectoryItem(item, language));
    if (!MONETIZATION_CONFIG.prioritizeFeaturedDirectory) return localized;
    return [...localized].sort(
      (a, b) => Number(Boolean(b.esDestacado)) - Number(Boolean(a.esDestacado))
    );
  }, [selectedCategory, directoryItems, language]);

  const {
    flatListRef,
    setPendingTargetId,
    highlightedId,
    setHighlightedId,
    handleScrollToIndexFailed,
    clearHighlight,
  } = useFlatListScrollToHighlighted(filteredDirectory);

  useEffect(() => {
    const unsubTabPress = navigation.addListener('tabPress', () => {
      setSelectedCategory('Todos');
      clearHighlight();
      navigation.setParams({ returnTo: undefined });
    });
    const unsubBlur = navigation.addListener('blur', () => {
      clearHighlight();
      navigation.setParams({ returnTo: undefined });
    });
    return () => {
      unsubTabPress();
      unsubBlur();
    };
  }, [navigation, clearHighlight]);

  useEffect(() => {
    const targetId = route?.params?.targetDirectoryId;
    if (!targetId) return;

    const matchedItem = directoryItems.find(
      (d) => d.id === targetId || d._id === targetId
    );
    const rawCat = route?.params?.targetCategory || matchedItem?.categoria;
    const nextCat =
      (rawCat &&
        DIRECTORY_CATEGORIES.find((c) =>
          matchesPlaceCategory({ categoria: rawCat }, c.key)
        )?.key) ||
      'Todos';
    const resolvedId = matchedItem?.id || targetId;

    if (nextCat !== selectedCategory) {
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

  const handleCall = useCallback(
    (item: DirectoryItemDTO) => {
      void callPhoneNumber(
        item.telefono,
        item.nombre,
        `${isEn ? 'Phone' : 'Tel'}: ${item.telefono}`
      );
    },
    [isEn]
  );

  const handleWhatsApp = useCallback(
    (item: DirectoryItemDTO) => {
      void openWhatsAppChat(
        item.whatsapp,
        isEn
          ? `Hello ${item.nombre}, I'm contacting you from the Celendín Explore app.`
          : `Hola ${item.nombre}, consulto desde la app Celendín Explore.`
      );
    },
    [isEn]
  );

  const handlePressRate = useCallback((target: DirectoryItemDTO) => {
    setSelectedStars(0);
    setRatingTarget(target);
  }, []);

  const keyExtractor = useCallback((item: DirectoryItemDTO) => item.id, []);

  const renderDirectoryItem = useCallback(
    ({ item }: ListRenderItemInfo<DirectoryItemDTO>) => (
      <DirectoryCard
        item={item}
        isHighlighted={highlightedId === item.id}
        isEn={isEn}
        colors={C}
        onPressRate={handlePressRate}
        onCall={handleCall}
        onWhatsApp={handleWhatsApp}
      />
    ),
    [highlightedId, isEn, C, handlePressRate, handleCall, handleWhatsApp]
  );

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
            clearHighlight();
            setSelectedCategory(catKey);
          }}
          colors={C}
        />
      </ScreenHeader>

      <MonetizationSlot isEn={isEn} colors={C} />

      <FlatList
        ref={flatListRef}
        data={filteredDirectory}
        keyExtractor={keyExtractor}
        renderItem={renderDirectoryItem}
        style={styles.listScroll}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        initialNumToRender={4}
        maxToRenderPerBatch={4}
        updateCellsBatchingPeriod={50}
        windowSize={5}
        removeClippedSubviews={Platform.OS === 'android'}
        onScrollToIndexFailed={handleScrollToIndexFailed}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setSelectedCategory('Todos');
              clearHighlight();
              void syncPlaces(true);
            }}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      />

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
