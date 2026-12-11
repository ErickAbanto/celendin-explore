import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Platform,
  RefreshControl,
  StatusBar,
  StyleSheet,
  View,
  type ListRenderItemInfo,
} from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, getColors } from '../styles/theme';
import { useSavedPlaces } from '../store/SavedPlacesContext';
import { localizePlace, tr } from '../constants/i18n';
import { matchesPlaceCategory } from '../utils/search';
import { useReturnOrigin } from '../hooks/useReturnOrigin';
import { useFlatListScrollToHighlighted } from '../hooks/useScrollToHighlighted';
import ScreenHeader from '../layout/ScreenHeader';
import CategoryChips, { type ChipItem } from '../ui/CategoryChips';
import PlaceCard from './places/PlaceCard';
import PlaceDetailScreen from './PlaceDetailScreen';
import type { PlaceDTO, RootTabParamList } from '../types/models';

const FILTER_TABS = [
  'Todos',
  'Naturaleza',
  'Miradores',
  'Cataratas',
  'Cultura',
  'Arqueología',
  'Aventura',
];

type Props = BottomTabScreenProps<RootTabParamList, 'Lugares'>;

export default function LugaresScreen({ route, navigation }: Props) {
  const insets = useSafeAreaInsets();
  const {
    places,
    refreshing,
    syncPlaces,
    toggleSaved,
    isSaved,
    darkMode,
    language,
  } = useSavedPlaces();

  const C = getColors(darkMode);
  const isEn = language === 'en';

  const [lugarDetalle, setLugarDetalle] = useState<PlaceDTO | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('Todos');

  const { returnToTab, handleReturnOrigin } = useReturnOrigin(
    route,
    navigation,
    Boolean(lugarDetalle)
  );

  const filteredPlaces = useMemo(() => {
    const base =
      selectedCategory === 'Todos'
        ? places
        : places.filter((item) => matchesPlaceCategory(item, selectedCategory));
    return base.map((item) => localizePlace(item, language));
  }, [places, selectedCategory, language]);

  const {
    flatListRef,
    setPendingTargetId,
    highlightedId,
    setHighlightedId,
    handleScrollToIndexFailed,
    clearHighlight,
  } = useFlatListScrollToHighlighted(filteredPlaces);

  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 4 : 16
  );

  useEffect(() => {
    const nombreElegido = route?.params?.lugarElegido;
    if (nombreElegido && places.length > 0) {
      const encontrado = places.find((l) => l.nombre === nombreElegido);
      if (encontrado) {
        setLugarDetalle(encontrado);
      }
      navigation.setParams({ lugarElegido: undefined });
    }
  }, [route?.params?.lugarElegido, places, navigation]);

  useEffect(() => {
    const targetId = route?.params?.targetPlaceId;
    const targetName = route?.params?.targetPlaceName;
    if (!targetId && !targetName) return;

    const matched = places.find(
      (p) =>
        (targetId && p.id === targetId) ||
        (targetName && p.nombre === targetName)
    );
    const rawCat =
      route?.params?.targetCategory ||
      matched?.categoriaFiltro ||
      matched?.categoria;
    const nextCat =
      (rawCat &&
        FILTER_TABS.find((t) =>
          matchesPlaceCategory({ categoria: rawCat }, t)
        )) ||
      'Todos';
    const resolvedId = matched?.id || targetId;

    setLugarDetalle(null);
    if (nextCat !== selectedCategory) {
      setSelectedCategory(nextCat);
    }
    setPendingTargetId(resolvedId || null);
    setHighlightedId(resolvedId || null);

    navigation.setParams({
      targetPlaceId: undefined,
      targetPlaceName: undefined,
      targetCategory: undefined,
      targetNonce: undefined,
    });
  }, [
    route?.params?.targetPlaceId,
    route?.params?.targetPlaceName,
    route?.params?.targetCategory,
    route?.params?.targetNonce,
    places,
    selectedCategory,
    navigation,
    setPendingTargetId,
    setHighlightedId,
  ]);

  useEffect(() => {
    const unsubTabPress = navigation.addListener('tabPress', () => {
      setLugarDetalle(null);
      setSelectedCategory('Todos');
      clearHighlight();
      navigation.setParams({ returnTo: undefined });
    });
    const unsubBlur = navigation.addListener('blur', () => {
      setLugarDetalle(null);
      clearHighlight();
      navigation.setParams({ returnTo: undefined });
    });
    return () => {
      unsubTabPress();
      unsubBlur();
    };
  }, [navigation, clearHighlight]);

  const chipItems = useMemo<ChipItem[]>(
    () => FILTER_TABS.map((cat) => ({ key: cat, label: tr(cat, language) })),
    [language]
  );

  const keyExtractor = useCallback((item: PlaceDTO) => item.id, []);

  const renderPlaceItem = useCallback(
    ({ item }: ListRenderItemInfo<PlaceDTO>) => (
      <PlaceCard
        item={item}
        saved={isSaved(item.id)}
        isHighlighted={highlightedId === item.id}
        isEn={isEn}
        language={language}
        colors={C}
        onToggleSaved={toggleSaved}
        onPressDetail={setLugarDetalle}
      />
    ),
    [isSaved, highlightedId, isEn, language, C, toggleSaved]
  );

  if (lugarDetalle) {
    const currentPlace =
      places.find((p) => p.id === lugarDetalle.id) || lugarDetalle;
    return (
      <PlaceDetailScreen
        lugar={currentPlace}
        onBack={() => {
          const lastId = currentPlace.id;
          setLugarDetalle(null);
          setPendingTargetId(lastId);
          setHighlightedId(lastId);
        }}
      />
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: C.background }]}>
      <ScreenHeader
        topInset={topInset}
        title={isEn ? 'Tourist Places' : 'Lugares Turísticos'}
        returnToTab={returnToTab}
        onReturn={handleReturnOrigin}
        colors={C}
      >
        <CategoryChips
          items={chipItems}
          selectedKey={selectedCategory}
          onSelect={(cat) => {
            clearHighlight();
            setSelectedCategory(cat);
          }}
          colors={C}
        />
      </ScreenHeader>

      <FlatList
        ref={flatListRef}
        data={filteredPlaces}
        keyExtractor={keyExtractor}
        renderItem={renderPlaceItem}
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
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  listScroll: { flex: 1 },
  listContent: { padding: 16, paddingBottom: 24 },
});
