import React, { useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  View,
} from 'react-native';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { getColors } from '../styles/theme';
import { useSavedPlaces } from '../store/SavedPlacesContext';
import SettingsAboutSection from './settings/SettingsAboutSection';
import SettingsControlSheets from './settings/SettingsControlSheets';
import SettingsInfoModal, {
  type SettingsModalTopic,
} from './settings/SettingsInfoModal';
import SettingsPreferencesSections from './settings/SettingsPreferencesSections';
import { settingsScreenStyles as styles } from './settings/SettingsScreen.styles';
import SettingsSupportSection from './settings/SettingsSupportSection';
import {
  formatPermissionBadge,
  useSettingsController,
} from './settings/useSettingsController';

export interface SettingsScreenProps {
  visible: boolean;
  onClose: () => void;
}

function SettingsContent({ onClose }: { onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const {
    darkMode,
    themeMode,
    setThemeMode,
    language,
    setLanguage,
    notificationPrefs,
    setNotificationPref,
    locationPrefs,
    setLocationPref,
    notifyLocationChanged,
  } = useSavedPlaces();

  const C = getColors(darkMode);
  const isEn = language === 'en';
  const [modalTopic, setModalTopic] = useState<SettingsModalTopic>(null);

  const ctrl = useSettingsController({
    isEn,
    language,
    setThemeMode,
    setLanguage,
    setNotificationPref,
    setLocationPref,
    notifyLocationChanged,
  });

  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 4 : 16
  );
  const bottomPad = Math.max(insets.bottom, 26);
  const locationBadge = formatPermissionBadge(ctrl.locationStatus, isEn);
  const notifBadge = formatPermissionBadge(ctrl.notifStatus, isEn);
  const activeNotifCount = Object.values(notificationPrefs).filter(Boolean).length;

  return (
    <View style={[styles.container, { backgroundColor: C.background }]}>
      <StatusBar barStyle="light-content" />
      <View style={[styles.notchBar, { height: topInset }]} />

      <View
        style={[
          styles.header,
          {
            backgroundColor: darkMode ? '#0A1511' : C.card,
            borderBottomColor: C.border,
          },
        ]}
      >
        <Pressable
          onPress={onClose}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={isEn ? 'Back to Profile' : 'Volver al Perfil'}
          style={({ pressed }) => [
            styles.backBtn,
            {
              backgroundColor: darkMode ? '#0E4B37' : C.primarySoft,
              borderColor: darkMode
                ? 'rgba(52, 211, 153, 0.28)'
                : 'rgba(15, 92, 65, 0.16)',
            },
            pressed && styles.pressedScale,
          ]}
        >
          <Feather
            name="arrow-left"
            size={19}
            color={darkMode ? '#34D399' : C.primary}
          />
        </Pressable>

        <View style={styles.headerTextCol}>
          <Text style={[styles.headerTitle, { color: C.text }]}>
            {isEn ? 'Settings' : 'Configuración'}
          </Text>
          <Text style={[styles.headerSubtitle, { color: C.textSecondary }]}>
            {isEn
              ? 'Customize your experience in Explora Celendín.'
              : 'Personaliza tu experiencia en Explora Celendín.'}
          </Text>
        </View>
      </View>

      {!!ctrl.toastMsg && (
        <View
          style={[
            styles.toastBar,
            {
              backgroundColor: darkMode ? '#0E4B37' : '#0F5C41',
              borderColor: darkMode ? 'rgba(52, 211, 153, 0.35)' : 'transparent',
            },
          ]}
        >
          <Feather name="check-circle" size={15} color="#34D399" />
          <Text style={styles.toastText}>{ctrl.toastMsg}</Text>
        </View>
      )}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPad }]}
        showsVerticalScrollIndicator={false}
      >
        <SettingsPreferencesSections
          isEn={isEn}
          darkMode={darkMode}
          colors={C}
          themeMode={themeMode}
          language={language}
          notifStatus={ctrl.notifStatus}
          activeNotifCount={activeNotifCount}
          locationBadge={locationBadge}
          onOpenSheet={ctrl.setActiveSheet}
        />
        <SettingsSupportSection
          isEn={isEn}
          darkMode={darkMode}
          colors={C}
          onOpenTopic={setModalTopic}
        />
        <SettingsAboutSection
          isEn={isEn}
          language={language}
          darkMode={darkMode}
          colors={C}
          onOpenTopic={setModalTopic}
        />
      </ScrollView>

      <SettingsControlSheets
        activeSheet={ctrl.activeSheet}
        onClose={() => ctrl.setActiveSheet(null)}
        isEn={isEn}
        darkMode={darkMode}
        colors={C}
        themeMode={themeMode}
        language={language}
        notificationPrefs={notificationPrefs}
        locationPrefs={locationPrefs}
        notifStatus={ctrl.notifStatus}
        locationBadge={locationBadge}
        notifBadge={notifBadge}
        activeNotifCount={activeNotifCount}
        onSelectTheme={ctrl.handleSelectTheme}
        onSelectLanguage={ctrl.handleSelectLanguage}
        onToggleNotification={ctrl.handleToggleNotification}
        onEnableAllNotifications={ctrl.handleEnableAllNotifications}
        onManageNotificationPermissions={ctrl.handleManageNotificationPermissions}
        onRequestLocation={ctrl.handleRequestLocation}
        onToggleLocationPref={ctrl.handleToggleLocationPref}
      />

      <SettingsInfoModal
        topic={modalTopic}
        language={language}
        darkMode={darkMode}
        colors={C}
        onClose={() => setModalTopic(null)}
        onOpenSupport={() => setModalTopic('support')}
        onNotify={ctrl.showToast}
      />
    </View>
  );
}

export default function SettingsScreen({ visible, onClose }: SettingsScreenProps) {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <SafeAreaProvider>
        <SettingsContent onClose={onClose} />
      </SafeAreaProvider>
    </Modal>
  );
}
