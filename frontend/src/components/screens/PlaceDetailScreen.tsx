import React, { useEffect, useState } from 'react';
import {
  BackHandler,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { getColors } from '../styles/theme';
import { useSavedPlaces } from '../store/SavedPlacesContext';
import { localizePlace } from '../constants/i18n';
import { getGoogleMapsEmbedUrl } from '../utils/maps';
import { getPlaceImageSource } from '../utils/images';
import {
  openGoogleMapsLocation,
  sharePlaceInfo,
} from '../native/externalLinks';
import PlaceHero from './places/detail/PlaceHero';
import PlaceMetricsStrip from './places/detail/PlaceMetricsStrip';
import PlaceOverviewTab from './places/detail/PlaceOverviewTab';
import PlaceMapTab from './places/detail/PlaceMapTab';
import PlaceReviewsTab from './places/detail/PlaceReviewsTab';
import type { PlaceDTO } from '../types/models';
import { placeDetailScreenStyles as styles } from './PlaceDetailScreen.styles';

type DetailTabKey = 'resumen' | 'mapa' | 'resenas';

const DETAIL_TABS: readonly {
  key: DetailTabKey;
  labelEs: string;
  labelEn: string;
}[] = [
  { key: 'resumen', labelEs: 'Información', labelEn: 'Overview' },
  { key: 'mapa', labelEs: 'Mapa', labelEn: 'Map' },
  { key: 'resenas', labelEs: 'Reseñas', labelEn: 'Reviews' },
];

export interface PlaceDetailScreenProps {
  place?: PlaceDTO;
  lugar?: PlaceDTO;
  onBack?: () => void;
}

export default function PlaceDetailScreen({
  place: placeProp,
  lugar,
  onBack,
}: PlaceDetailScreenProps) {
  const insets = useSafeAreaInsets();
  const {
    isSaved,
    toggleSaved,
    deviceRatings,
    submitPlaceReview,
    darkMode,
    language,
  } = useSavedPlaces();
  const rawPlace = placeProp || lugar;
  const place = rawPlace ? localizePlace(rawPlace, language) : null;
  const C = getColors(darkMode);
  const isEn = language === 'en';
  const [activeTab, setActiveTab] = useState<DetailTabKey>('resumen');

  const saved = place ? isSaved(place.id) : false;
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 4 : 16
  );
  const bottomPad = Math.max(
    insets.bottom,
    Platform.OS === 'android' ? 16 : 14
  );

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack?.();
      return true;
    });
    return () => sub.remove();
  }, [onBack]);

  useEffect(() => {
    setActiveTab('resumen');
  }, [place?.id, place?.nombre]);

  if (!place) return null;

  const iframeSrc = getGoogleMapsEmbedUrl(place);
  const imageSource = getPlaceImageSource(place);

  return (
    <View style={[styles.container, { backgroundColor: C.card }]}>
      <StatusBar barStyle="light-content" />
      <View style={[styles.notchBar, { height: topInset }]} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <PlaceHero
          place={place}
          imageSource={imageSource}
          saved={saved}
          topInset={topInset}
          isEn={isEn}
          colors={C}
          onBack={() => onBack?.()}
          onToggleSaved={() => toggleSaved(place.id)}
          onShare={() => {
            void sharePlaceInfo(place);
          }}
        />

        <PlaceMetricsStrip
          place={place}
          isEn={isEn}
          language={language}
          colors={C}
        />

        <View
          style={[
            styles.tabsBar,
            { backgroundColor: C.card, borderBottomColor: C.border },
          ]}
        >
          {DETAIL_TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                style={[
                  styles.tabBtn,
                  active && {
                    borderBottomColor: C.primaryLight,
                    borderBottomWidth: 2.5,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabBtnText,
                    { color: active ? C.primaryLight : C.textSecondary },
                  ]}
                >
                  {isEn ? tab.labelEn : tab.labelEs}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.tabBody}>
          {activeTab === 'resumen' && (
            <PlaceOverviewTab
              place={place}
              isEn={isEn}
              language={language}
              colors={C}
            />
          )}
          {activeTab === 'mapa' && (
            <PlaceMapTab
              place={place}
              iframeSrc={iframeSrc}
              isEn={isEn}
              colors={C}
            />
          )}
          {activeTab === 'resenas' && (
            <PlaceReviewsTab
              place={place}
              userRating={deviceRatings[place.id] ?? 0}
              isEn={isEn}
              colors={C}
              onRatePlace={(placeId, rating) => submitPlaceReview(placeId, rating)}
            />
          )}
        </View>
      </ScrollView>

      <View
        style={[
          styles.bottomBar,
          {
            paddingBottom: bottomPad,
            backgroundColor: C.card,
            borderTopColor: C.border,
          },
        ]}
      >
        <Pressable
          style={[
            styles.saveBottomBtn,
            {
              backgroundColor: saved
                ? darkMode
                  ? '#33151E'
                  : '#FFF1F2'
                : C.cardAlt,
              borderColor: saved ? '#FECDD3' : C.border,
            },
          ]}
          onPress={() => toggleSaved(place.id)}
        >
          <Ionicons
            name={saved ? 'heart' : 'heart-outline'}
            size={18}
            color={saved ? '#E11D48' : C.textSecondary}
          />
          <Text
            style={[
              styles.saveBottomText,
              { color: saved ? '#E11D48' : C.text },
            ]}
          >
            {saved
              ? isEn
                ? 'Saved'
                : 'Guardado'
              : isEn
              ? 'Save'
              : 'Guardar'}
          </Text>
        </Pressable>

        <Pressable
          style={styles.mapsBottomBtn}
          onPress={() => openGoogleMapsLocation(place)}
        >
          <Ionicons name="navigate-outline" size={17} color="#FFFFFF" />
          <Text style={styles.mapsBottomText}>Google Maps</Text>
        </Pressable>
      </View>
    </View>
  );
}
