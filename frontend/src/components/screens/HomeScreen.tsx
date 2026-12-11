import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, getColors } from '../styles/theme';
import { useSavedPlaces } from '../store/SavedPlacesContext';
import {
  localizeDirectoryItem,
  localizeEmergency,
  localizePlace,
  localizeTransport,
} from '../constants/i18n';
import { useCelendinWeather } from '../hooks/useCelendinWeather';
import { useSecretTap } from '../hooks/useSecretTap';
import {
  buildGlobalSearchResults,
  createSearchMatcher,
  matchesPlaceCategory,
} from '../utils/search';
import CategoryChips, { type ChipItem } from '../ui/CategoryChips';
import EmptyState from '../ui/EmptyState';
import HomeHeader from './home/HomeHeader';
import SavedCarousel from './home/SavedCarousel';
import FeaturedCarousel from './home/FeaturedCarousel';
import WeatherModal from './home/WeatherModal';
import SafetyModal from './home/SafetyModal';
import PlaceDetailScreen from './PlaceDetailScreen';
import type {
  PlaceDTO,
  RootTabParamList,
  SearchResultItem,
} from '../types/models';

type Props = BottomTabScreenProps<RootTabParamList, 'Inicio'>;

export default function HomeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const {
    places,
    directoryItems,
    savedPlaces,
    emergencyNumbers,
    busAgencies,
    refreshing,
    syncPlaces,
    isSaved,
    openAdminPanel,
    darkMode,
    language,
    weatherSyncKey,
  } = useSavedPlaces();

  const C = getColors(darkMode);
  const isEn = language === 'en';
  const [selectedCategory, setSelectedCategory] = useState('Todo');
  const [searchQuery, setSearchQuery] = useState('');
  const [infoModal, setInfoModal] = useState<'weather' | 'safety' | null>(null);
  const [lugarDetalleHome, setLugarDetalleHome] = useState<PlaceDTO | null>(
    null
  );

  const { liveWeather, refreshWeather } = useCelendinWeather(
    60000,
    weatherSyncKey
  );
  const handleSecretTap = useSecretTap(10, 750, () =>
    openAdminPanel('places')
  );

  useEffect(() => {
    const unsubTabPress = navigation.addListener('tabPress', () => {
      setLugarDetalleHome(null);
      setSelectedCategory('Todo');
      setSearchQuery('');
    });
    const unsubBlur = navigation.addListener('blur', () => {
      setLugarDetalleHome(null);
    });
    return () => {
      unsubTabPress();
      unsubBlur();
    };
  }, [navigation]);

  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 6 : 16
  );

  const { isSearching, textMatchesItem } = useMemo(
    () => createSearchMatcher(searchQuery),
    [searchQuery]
  );

  const localizedPlaces = useMemo(
    () => places.map((p) => localizePlace(p, language)),
    [places, language]
  );
  const localizedSaved = useMemo(
    () => savedPlaces.map((p) => localizePlace(p, language)),
    [savedPlaces, language]
  );
  const localizedDirectory = useMemo(
    () => (directoryItems || []).map((d) => localizeDirectoryItem(d, language)),
    [directoryItems, language]
  );
  const localizedTransport = useMemo(
    () => (busAgencies || []).map((b) => localizeTransport(b, language)),
    [busAgencies, language]
  );
  const localizedEmergencies = useMemo(
    () => (emergencyNumbers || []).map((e) => localizeEmergency(e, language)),
    [emergencyNumbers, language]
  );

  const filteredSavedPlaces = useMemo(() => {
    if (selectedCategory === 'Guardados') {
      return [];
    }
    return localizedSaved.filter(
      (item) =>
        textMatchesItem(item) &&
        (selectedCategory === 'Todo' ||
          matchesPlaceCategory(item, selectedCategory))
    );
  }, [localizedSaved, textMatchesItem, selectedCategory]);

  const featuredPlaces = useMemo<SearchResultItem[]>(() => {
    if (!isSearching) {
      if (selectedCategory === 'Todo') {
        const onlyFeatured = localizedPlaces.filter(
          (item) => item.esExperienciaHoy === true
        );
        return onlyFeatured.length > 0 ? onlyFeatured : localizedPlaces;
      }
      if (selectedCategory === 'Guardados') {
        return localizedPlaces.filter((item) => isSaved(item.id));
      }
      return localizedPlaces
        .filter((item) => matchesPlaceCategory(item, selectedCategory))
        .sort(
          (a, b) =>
            Number(b.esExperienciaHoy === true) -
            Number(a.esExperienciaHoy === true)
        );
    }

    return buildGlobalSearchResults({
      searchQuery,
      localizedPlaces,
      localizedDirectory,
      localizedTransport,
      localizedEmergencies,
    });
  }, [
    localizedPlaces,
    localizedDirectory,
    localizedTransport,
    localizedEmergencies,
    selectedCategory,
    searchQuery,
    isSearching,
    isSaved,
  ]);

  const categories = useMemo<ChipItem[]>(
    () => [
      { key: 'Todo', label: isEn ? 'All' : 'Todo' },
      {
        key: 'Guardados',
        label: isEn ? 'Saved' : 'Guardados',
        hasHeart: true,
      },
      { key: 'Naturaleza', label: isEn ? 'Nature' : 'Naturaleza' },
      { key: 'Miradores', label: isEn ? 'Viewpoints' : 'Miradores' },
      { key: 'Cataratas', label: isEn ? 'Waterfalls' : 'Cataratas' },
      { key: 'Cultura', label: isEn ? 'Culture' : 'Cultura' },
      { key: 'Arqueología', label: isEn ? 'Archaeology' : 'Arqueología' },
      { key: 'Artesanía', label: isEn ? 'Crafts' : 'Artesanía' },
      { key: 'Aventura', label: isEn ? 'Adventure' : 'Aventura' },
    ],
    [isEn]
  );

  const handleFeaturedPress = useCallback(
    (item: SearchResultItem) => {
      if (item._searchKind === 'directory') {
        navigation.navigate('Directorio', {
          returnTo: 'Inicio',
          targetDirectoryId: item._rawId,
          targetCategory: item._rawCategoria,
          targetNonce: Date.now(),
        });
      } else if (item._searchKind === 'transport') {
        navigation.navigate('Perfil / Offline', {
          returnTo: 'Inicio',
          targetSection: 'transport',
          targetTransportType: item._rawTipo || item.tipo || 'buses',
          targetTransportId: item._rawId,
          targetNonce: Date.now(),
        });
      } else if (item._searchKind === 'emergency') {
        navigation.navigate('Perfil / Offline', {
          returnTo: 'Inicio',
          targetSection: 'sos',
          targetEmergencyId: item._rawId,
          targetNonce: Date.now(),
        });
      } else if (isSearching) {
        navigation.navigate('Lugares', {
          returnTo: 'Inicio',
          targetPlaceId: item.id,
          targetPlaceName: item.nombre,
          targetCategory: item.categoriaRaw || item.categoria,
          targetNonce: Date.now(),
        });
      } else {
        const targetPlace = places.find((p) => p.id === item.id);
        if (targetPlace) setLugarDetalleHome(targetPlace);
      }
    },
    [navigation, isSearching, places]
  );

  const handlePressSeeAll = useCallback(
    () => navigation.navigate('Lugares'),
    [navigation]
  );

  if (lugarDetalleHome) {
    const currentPlace =
      places.find((p) => p.id === lugarDetalleHome.id) || lugarDetalleHome;
    return (
      <PlaceDetailScreen
        lugar={currentPlace}
        onBack={() => setLugarDetalleHome(null)}
      />
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: C.background }]}>
      <View style={[styles.notchBar, { height: topInset }]} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setSelectedCategory('Todo');
              setSearchQuery('');
              void syncPlaces(true);
              void refreshWeather(true);
            }}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      >
        <HomeHeader
          isEn={isEn}
          darkMode={darkMode}
          colors={C}
          language={language}
          liveWeather={liveWeather}
          searchQuery={searchQuery}
          onChangeSearch={setSearchQuery}
          onSecretTap={handleSecretTap}
          onPressWeather={() => {
            void refreshWeather(true);
            setInfoModal('weather');
          }}
          onPressSafety={() => setInfoModal('safety')}
        />

        <CategoryChips
          items={categories}
          selectedKey={selectedCategory}
          onSelect={setSelectedCategory}
          colors={C}
          heartColor={COLORS.pink}
          contentContainerStyle={styles.chipsRow}
        />

        <SavedCarousel
          items={filteredSavedPlaces}
          isEn={isEn}
          colors={C}
          onPressPlace={(place) => setLugarDetalleHome(place)}
        />

        {featuredPlaces.length > 0 ? (
          <FeaturedCarousel
            items={featuredPlaces}
            isSearching={isSearching}
            isEn={isEn}
            sectionTitle={
              selectedCategory === 'Todo'
                ? undefined
                : `${
                    categories.find((c) => c.key === selectedCategory)?.label ||
                    selectedCategory
                  } (${featuredPlaces.length})`
            }
            colors={C}
            onPressSeeAll={handlePressSeeAll}
            onPressItem={handleFeaturedPress}
          />
        ) : (
          <EmptyState
            icon={
              selectedCategory === 'Guardados'
                ? 'heart-outline'
                : 'compass-outline'
            }
            title={
              selectedCategory === 'Guardados'
                ? isEn
                  ? 'No saved places yet'
                  : 'Aún no tienes lugares guardados'
                : isEn
                ? 'No results'
                : 'Sin resultados'
            }
            actionLabel={isEn ? 'Show all' : 'Mostrar todo'}
            onAction={() => {
              setSearchQuery('');
              setSelectedCategory('Todo');
            }}
            colors={C}
          />
        )}
      </ScrollView>

      <WeatherModal
        visible={infoModal === 'weather'}
        liveWeather={liveWeather}
        isEn={isEn}
        language={language}
        colors={C}
        onClose={() => setInfoModal(null)}
      />

      <SafetyModal
        visible={infoModal === 'safety'}
        emergencyNumbers={localizedEmergencies}
        isEn={isEn}
        colors={C}
        onClose={() => setInfoModal(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  notchBar: { backgroundColor: '#0F5C41', width: '100%' },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 24 },
  chipsRow: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 4,
  },
});
