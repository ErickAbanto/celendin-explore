import React, { useEffect, useMemo, useState } from 'react';
import { Platform, ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getColors } from '../styles/theme';
import { useSavedPlaces } from '../store/SavedPlacesContext';
import { localizePlace, tr } from '../constants/i18n';
import { useReturnOrigin } from '../hooks/useReturnOrigin';
import { useScrollToHighlighted } from '../hooks/useScrollToHighlighted';
import {
  directoryItemToPlaceDTO,
  normalizeCatalogTitle,
} from '../utils/crossCatalog';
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
  'Artesanía',
  'Aventura',
];

type Props = BottomTabScreenProps<RootTabParamList, 'Lugares'>;

export default function LugaresScreen({ route, navigation }: Props) {
  const insets = useSafeAreaInsets();
  const {
    places,
    directoryItems,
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
    let base: PlaceDTO[];
    if (selectedCategory === 'Todos') {
      base = places;
    } else if (selectedCategory === 'Artesanía') {
      const ownArtesania = places.filter(
        (item) =>
          item.categoria === 'Artesanía' ||
          item.categoriaFiltro === 'Artesanía'
      );
      const seenIds = new Set(ownArtesania.map((p) => p.id));
      const seenNames = new Set(
        ownArtesania.map((p) => normalizeCatalogTitle(p.nombre))
      );
      const sharedFromDir = directoryItems
        .filter(
          (d) =>
            d.categoria === 'Artesanía' &&
            !seenIds.has(d.id) &&
            !seenNames.has(normalizeCatalogTitle(d.nombre))
        )
        .map(directoryItemToPlaceDTO);
      base = [...ownArtesania, ...sharedFromDir];
    } else {
      base = places.filter(
        (item) =>
          item.categoria === selectedCategory ||
          item.categoriaFiltro === selectedCategory
      );
    }
    return base.map((item) => localizePlace(item, language));
  }, [places, directoryItems, selectedCategory, language]);

  const {
    scrollRef,
    setPendingTargetId,
    highlightedId,
    setHighlightedId,
    registerItemY,
    resetYMap,
    clearHighlight,
  } = useScrollToHighlighted([filteredPlaces]);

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
      rawCat && FILTER_TABS.includes(rawCat) ? rawCat : 'Todos';
    const resolvedId = matched?.id || targetId;

    setLugarDetalle(null);
    if (nextCat !== selectedCategory) {
      resetYMap();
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
    resetYMap,
    setPendingTargetId,
    setHighlightedId,
  ]);

  useEffect(() => {
    const unsubTabPress = navigation.addListener('tabPress', () => {
      setLugarDetalle(null);
      clearHighlight();
      navigation.setParams({ returnTo: undefined });
      void syncPlaces();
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
  }, [navigation, clearHighlight, syncPlaces]);

  const chipItems = useMemo<ChipItem[]>(
    () => FILTER_TABS.map((cat) => ({ key: cat, label: tr(cat, language) })),
    [language]
  );

  if (lugarDetalle) {
    const currentPlace =
      places.find((p) => p.id === lugarDetalle.id) || lugarDetalle;
    return (
      <PlaceDetailScreen
        lugar={currentPlace}
        onBack={() => setLugarDetalle(null)}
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
            if (cat !== selectedCategory) resetYMap();
            clearHighlight();
            setSelectedCategory(cat);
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
        {filteredPlaces.map((item) => (
          <PlaceCard
            key={item.id}
            item={item}
            saved={isSaved(item.id)}
            isHighlighted={highlightedId === item.id}
            isEn={isEn}
            language={language}
            colors={C}
            onLayout={(e) => registerItemY(item.id, e.nativeEvent.layout.y)}
            onToggleSaved={toggleSaved}
            onPressDetail={setLugarDetalle}
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  listScroll: { flex: 1 },
  listContent: { padding: 16, paddingBottom: 24 },
});
