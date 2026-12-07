import React, { useEffect, useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather, Ionicons } from '@expo/vector-icons';
import { getColors } from '../styles/theme';
import { useSavedPlaces } from '../store/SavedPlacesContext';
import {
  localizeEmergency,
  localizePlace,
  localizeTransport,
} from '../constants/i18n';
import { useReturnOrigin } from '../hooks/useReturnOrigin';
import { useScrollToHighlighted } from '../hooks/useScrollToHighlighted';
import { callPhoneNumber } from '../native/externalLinks';
import ProfileHeroCard from './profile/ProfileHeroCard';
import SavedPlacesSlider from './profile/SavedPlacesSlider';
import OfflineMapBanner from './home/OfflineMapBanner';
import TransportSectionCard from './profile/TransportSectionCard';
import ProfilePreferencesCard from './profile/ProfilePreferencesCard';
import SosModal from './profile/SosModal';
import TransportModal from './profile/TransportModal';
import PlaceDetailScreen from './PlaceDetailScreen';
import SettingsScreen from './SettingsScreen';
import type {
  PlaceDTO,
  RootTabParamList,
  TransportType,
} from '../types/models';

type Props = BottomTabScreenProps<RootTabParamList, 'Perfil / Offline'>;

export default function ContactScreen({ route, navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const {
    places,
    savedPlaces: rawSavedPlaces,
    emergencyNumbers: rawEmergencyNumbers,
    busAgencies: rawBusAgencies,
    darkMode,
    themeMode,
    language,
    setShowWelcome,
  } = useSavedPlaces();

  const C = getColors(darkMode);
  const isEn = language === 'en';
  const savedPlaces = useMemo(
    () => rawSavedPlaces.map((p) => localizePlace(p, language)),
    [rawSavedPlaces, language]
  );
  const emergencyNumbers = useMemo(
    () => rawEmergencyNumbers.map((e) => localizeEmergency(e, language)),
    [rawEmergencyNumbers, language]
  );
  const busAgencies = useMemo(
    () => rawBusAgencies.map((b) => localizeTransport(b, language)),
    [rawBusAgencies, language]
  );

  const [sosModalVisible, setSosModalVisible] = useState(false);
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [transportModalType, setTransportModalType] =
    useState<TransportType | null>(null);
  const [lugarDetallePerfil, setLugarDetallePerfil] = useState<PlaceDTO | null>(
    null
  );

  const { returnToTab, handleReturnOrigin } = useReturnOrigin(
    route,
    navigation,
    Boolean(
      lugarDetallePerfil || sosModalVisible || transportModalType !== null
    )
  );

  const sosScroll = useScrollToHighlighted([sosModalVisible], 8);
  const transportScroll = useScrollToHighlighted([transportModalType], 8);

  useEffect(() => {
    const section = route?.params?.targetSection;
    if (!section) return;

    setLugarDetallePerfil(null);
    if (section === 'transport') {
      const nextType = route?.params?.targetTransportType || 'buses';
      const targetId = route?.params?.targetTransportId || null;
      setSosModalVisible(false);
      transportScroll.resetYMap();
      setTransportModalType(nextType);
      transportScroll.setPendingTargetId(targetId);
      transportScroll.setHighlightedId(targetId);
    } else if (section === 'sos') {
      const targetId = route?.params?.targetEmergencyId || null;
      setTransportModalType(null);
      sosScroll.resetYMap();
      setSosModalVisible(true);
      sosScroll.setPendingTargetId(targetId);
      sosScroll.setHighlightedId(targetId);
    }

    navigation.setParams({
      targetSection: undefined,
      targetTransportType: undefined,
      targetTransportId: undefined,
      targetEmergencyId: undefined,
      targetNonce: undefined,
    });
  }, [
    route?.params?.targetSection,
    route?.params?.targetTransportType,
    route?.params?.targetTransportId,
    route?.params?.targetEmergencyId,
    route?.params?.targetNonce,
    navigation,
    sosScroll,
    transportScroll,
  ]);

  useEffect(() => {
    const resetAll = () => {
      setLugarDetallePerfil(null);
      setSosModalVisible(false);
      setSettingsVisible(false);
      setTransportModalType(null);
      sosScroll.clearHighlight();
      transportScroll.clearHighlight();
      navigation.setParams({ returnTo: undefined });
    };
    const unsubTabPress = navigation.addListener('tabPress', resetAll);
    const unsubBlur = navigation.addListener('blur', resetAll);
    return () => {
      unsubTabPress();
      unsubBlur();
    };
  }, [navigation, sosScroll, transportScroll]);

  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 4 : 16
  );
  const savedCardWidth = Math.max(width - 32, 260);

  const callEmergency = (tel: string) => {
    void callPhoneNumber(
      tel,
      isEn ? 'Emergency' : 'Emergencia',
      isEn ? `Dial ${tel}` : `Marca el número ${tel}`
    );
  };

  if (lugarDetallePerfil) {
    const currentPlace =
      places.find((p) => p.id === lugarDetallePerfil.id) || lugarDetallePerfil;
    return (
      <PlaceDetailScreen
        lugar={currentPlace}
        onBack={() => setLugarDetallePerfil(null)}
      />
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: C.background }]}>
      <StatusBar barStyle="light-content" />
      <View style={[styles.notchBar, { height: topInset }]} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topHeaderRow}>
          <View style={styles.topHeaderLeft}>
            {returnToTab ? (
              <Pressable
                style={[
                  styles.backOriginPill,
                  { backgroundColor: C.card, borderColor: C.border },
                ]}
                onPress={handleReturnOrigin}
              >
                <Ionicons name="arrow-back" size={16} color={C.primaryLight} />
                <Text style={[styles.backOriginText, { color: C.text }]}>
                  {isEn ? 'Back to Search' : 'Volver a Inicio'}
                </Text>
              </Pressable>
            ) : (
              <Text style={[styles.screenTitle, { color: C.text }]}>
                {isEn ? 'Profile' : 'Perfil'}
              </Text>
            )}
          </View>

          <Pressable
            onPress={() => setSettingsVisible(true)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={isEn ? 'Settings' : 'Configuración'}
            style={({ pressed }) => [
              styles.settingsBtn,
              pressed && styles.settingsBtnPressed,
            ]}
          >
            <Feather name="settings" size={19} color="#2DD4BF" />
          </Pressable>
        </View>

        <ProfileHeroCard
          isEn={isEn}
          onPressSos={() => setSosModalVisible(true)}
        />

        <OfflineMapBanner
          isEn={isEn}
          darkMode={darkMode}
          colors={C}
          compact
        />

        <SavedPlacesSlider
          savedPlaces={savedPlaces}
          cardWidth={savedCardWidth}
          isEn={isEn}
          darkMode={darkMode}
          language={language}
          colors={C}
          onPressPlace={(place) => {
            const target = places.find((p) => p.id === place.id) || place;
            setLugarDetallePerfil(target);
          }}
        />

        <TransportSectionCard
          isEn={isEn}
          darkMode={darkMode}
          colors={C}
          onOpenTransport={setTransportModalType}
        />

        <ProfilePreferencesCard
          themeMode={themeMode}
          language={language}
          isEn={isEn}
          darkMode={darkMode}
          colors={C}
          onOpenSettings={() => setSettingsVisible(true)}
          onOpenWelcome={() => setShowWelcome(true)}
        />
      </ScrollView>

      <SettingsScreen
        visible={settingsVisible}
        onClose={() => setSettingsVisible(false)}
      />

      <SosModal
        visible={sosModalVisible}
        emergencyNumbers={emergencyNumbers}
        highlightedId={sosScroll.highlightedId}
        scrollRef={sosScroll.scrollRef}
        onRegisterItemY={sosScroll.registerItemY}
        isEn={isEn}
        colors={C}
        onCall={callEmergency}
        onClose={() => setSosModalVisible(false)}
      />

      <TransportModal
        transportModalType={transportModalType}
        busAgencies={busAgencies}
        highlightedId={transportScroll.highlightedId}
        scrollRef={transportScroll.scrollRef}
        onRegisterItemY={transportScroll.registerItemY}
        isEn={isEn}
        colors={C}
        onClose={() => setTransportModalType(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  notchBar: { backgroundColor: '#0F5C41', width: '100%' },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 30 },
  topHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  topHeaderLeft: {
    flex: 1,
    paddingRight: 12,
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  settingsBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#0E4B37',
    borderWidth: 1,
    borderColor: 'rgba(45, 212, 191, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsBtnPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.94 }],
  },
  backOriginPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  backOriginText: { fontSize: 12.5, fontWeight: '700' },
});
