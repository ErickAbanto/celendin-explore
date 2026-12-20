import React, { useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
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
import {
  ABOUT_COPY,
  getAppVersionMetadata,
} from '../constants/settingsContent';
import {
  SettingsActionRow,
  SettingsSection,
} from './settings/SettingsPrimitives';
import SettingsControlSheets from './settings/SettingsControlSheets';
import SettingsInfoModal, {
  type SettingsModalTopic,
} from './settings/SettingsInfoModal';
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
  const about = ABOUT_COPY[language];
  const versionMeta = getAppVersionMetadata();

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

  const currentAppearanceLabel =
    themeMode === 'system'
      ? isEn
        ? 'System'
        : 'Sistema'
      : themeMode === 'dark'
      ? isEn
        ? 'Dark'
        : 'Oscuro'
      : isEn
      ? 'Light'
      : 'Claro';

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
              borderColor: darkMode
                ? 'rgba(52, 211, 153, 0.35)'
                : 'transparent',
            },
          ]}
        >
          <Feather name="check-circle" size={15} color="#34D399" />
          <Text style={styles.toastText}>{ctrl.toastMsg}</Text>
        </View>
      )}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: bottomPad },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <SettingsSection
          title={isEn ? 'Preferences' : 'Preferencias'}
          colors={C}
        >
          <SettingsActionRow
            icon={
              themeMode === 'dark'
                ? 'moon'
                : themeMode === 'light'
                ? 'sun'
                : 'smartphone'
            }
            title={isEn ? 'Appearance' : 'Apariencia'}
            description={
              isEn
                ? 'Select system, light or dark theme'
                : 'Elige tema del sistema, claro u oscuro'
            }
            badgeText={currentAppearanceLabel}
            badgeTone="emerald"
            onPress={() => ctrl.setActiveSheet('appearance')}
            darkMode={darkMode}
            colors={C}
          />

          <SettingsActionRow
            icon="globe"
            title={isEn ? 'Language' : 'Idioma'}
            description={
              isEn
                ? 'Change app interface language'
                : 'Cambia el idioma de la interfaz'
            }
            badgeText={language.toUpperCase()}
            badgeTone="emerald"
            onPress={() => ctrl.setActiveSheet('language')}
            isLast
            darkMode={darkMode}
            colors={C}
          />
        </SettingsSection>

        <SettingsSection
          title={isEn ? 'Notifications' : 'Notificaciones'}
          colors={C}
        >
          <SettingsActionRow
            icon="bell"
            title={isEn ? 'General notifications' : 'Notificaciones generales'}
            description={
              ctrl.notifStatus === 'denied'
                ? isEn
                  ? 'Disabled in phone settings — tap to enable'
                  : 'Apagadas en el teléfono — toca aquí para habilitar'
                : ctrl.notifStatus === 'prompt'
                ? isEn
                  ? 'Permission not yet enabled — tap to allow alerts'
                  : 'Falta habilitar el permiso — toca para activar alertas'
                : isEn
                ? 'Tap to enable or customize all alert categories'
                : 'Presiona para activar o configurar todas las alertas'
            }
            badgeText={
              ctrl.notifStatus === 'denied'
                ? isEn
                  ? 'Blocked'
                  : 'Apagadas'
                : ctrl.notifStatus === 'prompt'
                ? isEn
                  ? 'Enable'
                  : 'Habilitar'
                : `${activeNotifCount}/6`
            }
            badgeTone={
              ctrl.notifStatus === 'denied'
                ? 'amber'
                : ctrl.notifStatus === 'prompt'
                ? 'neutral'
                : activeNotifCount > 0
                ? 'emerald'
                : 'neutral'
            }
            onPress={() => ctrl.setActiveSheet('notifications')}
            isLast
            darkMode={darkMode}
            colors={C}
          />
        </SettingsSection>

        <SettingsSection
          title={isEn ? 'Location & Permissions' : 'Ubicación y Permisos'}
          colors={C}
        >
          <SettingsActionRow
            icon="map-pin"
            title={
              isEn
                ? 'Location & notification permissions'
                : 'Permisos de ubicación y notificaciones'
            }
            description={
              isEn
                ? 'GPS access, nearby places, distances & notifications'
                : 'Acceso GPS, lugares cercanos, distancias y avisos'
            }
            badgeText={locationBadge.text}
            badgeTone={locationBadge.tone}
            onPress={() => ctrl.setActiveSheet('permissions')}
            isLast
            darkMode={darkMode}
            colors={C}
          />
        </SettingsSection>

        <SettingsSection
          title={isEn ? 'Help & Support' : 'Ayuda y Soporte'}
          colors={C}
        >
          <SettingsActionRow
            icon="help-circle"
            title={isEn ? 'Frequently Asked Questions' : 'Preguntas frecuentes'}
            description={
              isEn
                ? 'Offline mode, favorites, transport & SOS'
                : 'Modo offline, favoritos, transporte y SOS'
            }
            onPress={() => setModalTopic('faq')}
            darkMode={darkMode}
            colors={C}
          />
          <SettingsActionRow
            icon="life-buoy"
            title={isEn ? 'Help Center' : 'Centro de ayuda'}
            description={
              isEn
                ? 'Quick guides to navigate Explora Celendín'
                : 'Guías rápidas para usar Explora Celendín'
            }
            onPress={() => setModalTopic('help')}
            darkMode={darkMode}
            colors={C}
          />
          <SettingsActionRow
            icon="message-square"
            title={isEn ? 'Send Suggestions' : 'Enviar sugerencias'}
            description={
              isEn
                ? 'Share ideas for routes or improvements'
                : 'Propón nuevos atractivos o mejoras'
            }
            onPress={() => setModalTopic('feedback')}
            darkMode={darkMode}
            colors={C}
          />
          <SettingsActionRow
            icon="alert-triangle"
            iconColor="#F5A623"
            title={isEn ? 'Report a Problem' : 'Reportar un problema'}
            description={
              isEn
                ? 'Report errors or outdated info'
                : 'Informa fallos o datos desactualizados'
            }
            onPress={() => setModalTopic('report')}
            darkMode={darkMode}
            colors={C}
          />
          <SettingsActionRow
            icon="mail"
            title={isEn ? 'Contact Support' : 'Contactar con soporte'}
            description={
              isEn
                ? 'Direct assistance by email'
                : 'Atención directa con el equipo'
            }
            onPress={() => setModalTopic('support')}
            isLast
            darkMode={darkMode}
            colors={C}
          />
        </SettingsSection>

        <SettingsSection
          title={isEn ? 'About the App' : 'Acerca de la Aplicación'}
          colors={C}
        >
          <View style={[styles.aboutTopCard, { borderBottomColor: C.border }]}>
            <View style={styles.aboutLogoBox}>
              <Feather name="compass" size={20} color="#34D399" />
            </View>
            <View style={styles.aboutTextCol}>
              <Text style={[styles.aboutName, { color: C.text }]}>
                {about.name}
              </Text>
              <Text
                style={[styles.aboutShortDesc, { color: C.textSecondary }]}
                numberOfLines={2}
              >
                {about.description}
              </Text>
            </View>
          </View>

          <SettingsActionRow
            icon="info"
            title={
              isEn
                ? 'Project objective & developers'
                : 'Objetivo del proyecto y desarrolladores'
            }
            onPress={() => setModalTopic('about')}
            darkMode={darkMode}
            colors={C}
          />
          <SettingsActionRow
            icon="shield"
            title={isEn ? 'Privacy Policy' : 'Política de privacidad'}
            onPress={() => setModalTopic('privacy')}
            darkMode={darkMode}
            colors={C}
          />
          <SettingsActionRow
            icon="file-text"
            title={isEn ? 'Terms & Conditions' : 'Términos y condiciones'}
            onPress={() => setModalTopic('terms')}
            isLast
            darkMode={darkMode}
            colors={C}
          />
        </SettingsSection>

        <SettingsSection
          title={isEn ? 'Version & Updates' : 'Versión y Actualizaciones'}
          colors={C}
        >
          <SettingsActionRow
            icon="layers"
            title={
              isEn
                ? 'Installed version & build'
                : 'Versión y compilación instalada'
            }
            description={
              isEn
                ? `Internal build ${versionMeta.buildNumber} · Updated ${versionMeta.updatedDateEn}`
                : `Compilación interna ${versionMeta.buildNumber} · ${versionMeta.updatedDateEs}`
            }
            badgeText={`v${versionMeta.version}`}
            badgeTone="emerald"
            onPress={() => setModalTopic('versionInfo')}
            darkMode={darkMode}
            colors={C}
          />
          <SettingsActionRow
            icon="star"
            title={isEn ? "What's new in this version" : 'Novedades de la versión'}
            description={
              isEn
                ? 'View recent improvements and features'
                : 'Consulta las mejoras incluidas en esta entrega'
            }
            onPress={() => setModalTopic('releaseNotes')}
            darkMode={darkMode}
            colors={C}
          />
          <SettingsActionRow
            icon="refresh-cw"
            title={isEn ? 'Check for updates' : 'Buscar actualizaciones'}
            description={
              isEn
                ? 'Check app update service availability'
                : 'Verifica la disponibilidad de nuevas versiones'
            }
            onPress={() => setModalTopic('checkUpdates')}
            isLast
            darkMode={darkMode}
            colors={C}
          />
        </SettingsSection>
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
        onManageNotificationPermissions={
          ctrl.handleManageNotificationPermissions
        }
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

export default function SettingsScreen({
  visible,
  onClose,
}: SettingsScreenProps) {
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

const styles = StyleSheet.create({
  container: { flex: 1 },
  notchBar: { backgroundColor: '#0F5C41', width: '100%' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressedScale: {
    opacity: 0.82,
    transform: [{ scale: 0.96 }],
  },
  headerTextCol: { flex: 1 },
  headerTitle: {
    fontSize: 21,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  headerSubtitle: {
    fontSize: 12.5,
    marginTop: 2,
    lineHeight: 17,
  },
  toastBar: {
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
    flex: 1,
  },
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  aboutTopCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
    borderBottomWidth: 1,
  },
  aboutLogoBox: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#0E4B37',
    alignItems: 'center',
    justifyContent: 'center',
  },
  aboutTextCol: {
    flex: 1,
  },
  aboutName: {
    fontSize: 15,
    fontWeight: '800',
  },
  aboutShortDesc: {
    fontSize: 12,
    lineHeight: 16.5,
    marginTop: 2,
  },
});
