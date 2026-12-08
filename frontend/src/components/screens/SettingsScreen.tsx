import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  AppState,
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
  APPEARANCE_OPTIONS,
  LOCATION_PREF_OPTIONS,
  NOTIFICATION_OPTIONS,
  getAppVersionMetadata,
} from '../constants/settingsContent';
import {
  checkLocationPermission,
  checkNotificationPermission,
  openSystemPermissionSettings,
  requestLocationPermission,
  requestNotificationPermission,
  sendLocalNotification,
} from '../native/platformPermissions';
import {
  SettingsActionRow,
  SettingsSection,
  SettingsSwitchRow,
} from './settings/SettingsPrimitives';
import SettingsBottomSheet from './settings/SettingsBottomSheet';
import SettingsInfoModal, {
  type SettingsModalTopic,
} from './settings/SettingsInfoModal';
import type {
  LanguageCode,
  LocationPreferences,
  NotificationPreferences,
  PlatformPermissionStatus,
  ThemeMode,
} from '../types/models';

export interface SettingsScreenProps {
  visible: boolean;
  onClose: () => void;
}

type ActiveControlSheet =
  | 'appearance'
  | 'language'
  | 'notifications'
  | 'permissions'
  | null;

function formatPermissionBadge(
  status: PlatformPermissionStatus,
  isEn: boolean
): { text: string; tone: 'emerald' | 'amber' | 'neutral' } {
  if (status === 'granted') {
    return { text: isEn ? 'Allowed' : 'Permitido', tone: 'emerald' };
  }
  if (status === 'denied') {
    return { text: isEn ? 'Denied' : 'Denegado', tone: 'amber' };
  }
  if (status === 'system_settings') {
    return { text: isEn ? 'System' : 'Ajustes', tone: 'neutral' };
  }
  if (status === 'unavailable') {
    return { text: isEn ? 'Unavailable' : 'No disp.', tone: 'neutral' };
  }
  return { text: isEn ? 'Ask' : 'Solicitar', tone: 'neutral' };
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

  const [locationStatus, setLocationStatus] =
    useState<PlatformPermissionStatus>('prompt');
  const [notifStatus, setNotifStatus] =
    useState<PlatformPermissionStatus>('prompt');
  const [activeSheet, setActiveSheet] = useState<ActiveControlSheet>(null);
  const [modalTopic, setModalTopic] = useState<SettingsModalTopic>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMsg(null);
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const refreshPlatformPermissions = useCallback(async () => {
    const [loc, notif] = await Promise.all([
      checkLocationPermission(),
      checkNotificationPermission(),
    ]);
    setLocationStatus(loc);
    setNotifStatus(notif);
  }, []);

  useEffect(() => {
    void refreshPlatformPermissions();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void refreshPlatformPermissions();
      }
    });
    return () => sub.remove();
  }, [refreshPlatformPermissions]);

  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 4 : 16
  );
  const bottomPad = Math.max(insets.bottom, 26);

  const handleSelectTheme = (mode: ThemeMode) => {
    setThemeMode(mode);
    setActiveSheet(null);
    const label =
      mode === 'light'
        ? isEn
          ? 'Light theme applied'
          : 'Tema claro aplicado'
        : mode === 'dark'
        ? isEn
          ? 'Dark theme applied'
          : 'Tema oscuro aplicado'
        : isEn
        ? 'Using phone system theme'
        : 'Usando tema del teléfono';
    showToast(label);
  };

  const handleSelectLanguage = (nextLang: LanguageCode) => {
    setActiveSheet(null);
    if (nextLang === language) return;
    setLanguage(nextLang);
    showToast(
      nextLang === 'en'
        ? 'Language updated to English'
        : 'Idioma actualizado a Español'
    );
  };

  const handleToggleNotification = async (
    key: keyof NotificationPreferences,
    next: boolean
  ) => {
    setNotificationPref(key, next);
    if (
      next &&
      notifStatus !== 'granted' &&
      notifStatus !== 'system_settings'
    ) {
      const res = await requestNotificationPermission(isEn);
      setNotifStatus(res.status);
      if (res.status === 'granted') {
        showToast(
          isEn
            ? 'Notifications enabled on device'
            : 'Notificaciones habilitadas en el dispositivo'
        );
        return;
      }
      if (res.needsSystemSettings && Platform.OS !== 'web') {
        Alert.alert(
          isEn ? 'Enable Notifications' : 'Habilitar notificaciones',
          isEn
            ? 'System notifications are off for this app. Open Android/iOS settings to enable them.'
            : 'Las notificaciones del sistema están apagadas para esta app. Abre los ajustes del teléfono para habilitarlas.',
          [
            { text: isEn ? 'Later' : 'Después', style: 'cancel' },
            {
              text: isEn ? 'Open Settings' : 'Abrir ajustes',
              onPress: () => {
                void openSystemPermissionSettings();
              },
            },
          ]
        );
        return;
      }
    }
    showToast(
      isEn
        ? 'Notification preference saved'
        : 'Preferencia de notificación guardada'
    );
  };

  const handleEnableAllNotifications = async () => {
    for (const opt of NOTIFICATION_OPTIONS) {
      setNotificationPref(opt.key, true);
    }
    if (notifStatus !== 'granted' && notifStatus !== 'system_settings') {
      await handleManageNotificationPermissions();
    } else {
      showToast(
        isEn
          ? 'All notification categories enabled'
          : 'Todas las notificaciones activadas'
      );
    }
  };

  const handleRequestLocation = async () => {
    if (locationStatus === 'granted') {
      if (Platform.OS === 'web') {
        showToast(
          isEn
            ? 'Location is allowed in your browser settings.'
            : 'La ubicación está permitida en tu navegador.'
        );
        return;
      }
      Alert.alert(
        isEn ? 'Location Permission Active' : 'Permiso de ubicación activo',
        isEn
          ? 'To revoke location access, manage permissions from your device system settings.'
          : 'Para modificar o revocar el acceso a ubicación, gestiona el permiso en los ajustes del sistema.',
        [
          { text: isEn ? 'Close' : 'Cerrar', style: 'cancel' },
          {
            text: isEn ? 'Open Settings' : 'Abrir ajustes',
            onPress: () => {
              void openSystemPermissionSettings();
            },
          },
        ]
      );
      return;
    }

    const res = await requestLocationPermission(isEn);
    setLocationStatus(res.status);

    if (res.status === 'granted') {
      notifyLocationChanged();
      showToast(
        isEn ? 'Location access granted' : 'Acceso a ubicación concedido'
      );
    } else if (res.needsSystemSettings) {
      if (Platform.OS === 'web') {
        showToast(
          isEn
            ? 'Location permission is blocked in your browser.'
            : 'El permiso de ubicación está bloqueado en el navegador.'
        );
      } else {
        Alert.alert(
          isEn ? 'Location Permission' : 'Permiso de ubicación',
          isEn
            ? 'Enable location permission in your device system settings.'
            : 'Activa el permiso de ubicación desde los ajustes de tu dispositivo.',
          [
            { text: isEn ? 'Cancel' : 'Cancelar', style: 'cancel' },
            {
              text: isEn ? 'Open Settings' : 'Abrir ajustes',
              onPress: () => {
                void openSystemPermissionSettings();
              },
            },
          ]
        );
      }
    } else if (res.status === 'unavailable') {
      showToast(
        isEn
          ? 'Location service is unavailable on this device.'
          : 'El servicio de ubicación no está disponible en este dispositivo.'
      );
    } else {
      showToast(
        isEn
          ? 'Location permission not granted'
          : 'Permiso de ubicación no concedido'
      );
    }
  };

  const handleToggleLocationPref = async (
    key: keyof LocationPreferences,
    next: boolean
  ) => {
    setLocationPref(key, next);
    if (
      next &&
      locationStatus !== 'granted' &&
      locationStatus !== 'system_settings'
    ) {
      showToast(
        isEn
          ? 'Saved. Allow location access above to enable this feature.'
          : 'Guardado. Permite el acceso a ubicación arriba para activar esta función.'
      );
    } else {
      showToast(
        isEn ? 'Location preference saved' : 'Preferencia de ubicación guardada'
      );
    }
  };

  const handleManageNotificationPermissions = async () => {
    if (notifStatus === 'granted') {
      if (Platform.OS === 'web') {
        showToast(
          isEn
            ? 'Notifications are allowed in your browser settings.'
            : 'Las notificaciones están permitidas en tu navegador.'
        );
        return;
      }
      Alert.alert(
        isEn ? 'Notifications Active' : 'Notificaciones activas',
        isEn
          ? 'Notification permission is already granted. You can manage channels in system settings.'
          : 'El permiso de notificaciones ya está habilitado. Puedes administrar los canales en ajustes del sistema.',
        [
          { text: isEn ? 'Close' : 'Cerrar', style: 'cancel' },
          {
            text: isEn ? 'Send Test' : 'Probar aviso',
            onPress: () => {
              void sendLocalNotification(
                'Explora Celendín',
                isEn
                  ? 'Notifications are enabled and working properly.'
                  : 'Las notificaciones están activadas y funcionando correctamente.'
              );
            },
          },
          {
            text: isEn ? 'Open Settings' : 'Abrir ajustes',
            onPress: () => {
              void openSystemPermissionSettings();
            },
          },
        ]
      );
      return;
    }

    const res = await requestNotificationPermission(isEn);
    setNotifStatus(res.status);

    if (res.status === 'granted') {
      showToast(
        isEn
          ? 'Notification permission active'
          : 'Permiso de notificaciones activo'
      );
    } else if (res.needsSystemSettings) {
      if (Platform.OS === 'web') {
        showToast(
          isEn
            ? 'Notifications are blocked in your browser settings.'
            : 'Las notificaciones están bloqueadas en el navegador.'
        );
      } else if (Platform.OS === 'android') {
        Alert.alert(
          isEn ? 'Notification Permissions' : 'Permisos de notificaciones',
          isEn
            ? 'Manage notification permissions in your device system settings.'
            : 'Administra los permisos de notificaciones en los ajustes del sistema.',
          [
            { text: isEn ? 'Cancel' : 'Cancelar', style: 'cancel' },
            {
              text: isEn ? 'Open Settings' : 'Abrir ajustes',
              onPress: () => {
                void openSystemPermissionSettings();
              },
            },
          ]
        );
      }
    } else if (res.status === 'unavailable') {
      showToast(
        isEn
          ? 'Browser notifications are not supported here.'
          : 'Las notificaciones del navegador no están disponibles aquí.'
      );
    }
  };

  const locationBadge = formatPermissionBadge(locationStatus, isEn);
  const notifBadge = formatPermissionBadge(notifStatus, isEn);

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

  const languagesList: readonly {
    code: LanguageCode;
    title: string;
    desc: string;
  }[] = [
    {
      code: 'es',
      title: 'Español (ES)',
      desc: isEn
        ? 'Interface, places and routes in Spanish.'
        : 'Interfaz, atractivos y rutas en español.',
    },
    {
      code: 'en',
      title: 'Inglés (EN)',
      desc: isEn
        ? 'Interface, places and routes in English.'
        : 'Interfaz, atractivos y rutas en inglés.',
    },
  ];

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

      {!!toastMsg && (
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
          <Text style={styles.toastText}>{toastMsg}</Text>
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
        {/* A. PREFERENCIAS */}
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
            onPress={() => setActiveSheet('appearance')}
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
            onPress={() => setActiveSheet('language')}
            isLast
            darkMode={darkMode}
            colors={C}
          />
        </SettingsSection>

        {/* B. NOTIFICACIONES */}
        <SettingsSection
          title={isEn ? 'Notifications' : 'Notificaciones'}
          colors={C}
        >
          <SettingsActionRow
            icon="bell"
            title={isEn ? 'General notifications' : 'Notificaciones generales'}
            description={
              notifStatus === 'denied'
                ? isEn
                  ? 'Disabled in phone settings — tap to enable'
                  : 'Apagadas en el teléfono — toca aquí para habilitar'
                : notifStatus === 'prompt'
                ? isEn
                  ? 'Permission not yet enabled — tap to allow alerts'
                  : 'Falta habilitar el permiso — toca para activar alertas'
                : isEn
                ? 'Tap to enable or customize all alert categories'
                : 'Presiona para activar o configurar todas las alertas'
            }
            badgeText={
              notifStatus === 'denied'
                ? isEn
                  ? 'Blocked'
                  : 'Apagadas'
                : notifStatus === 'prompt'
                ? isEn
                  ? 'Enable'
                  : 'Habilitar'
                : `${activeNotifCount}/6`
            }
            badgeTone={
              notifStatus === 'denied'
                ? 'amber'
                : notifStatus === 'prompt'
                ? 'neutral'
                : activeNotifCount > 0
                ? 'emerald'
                : 'neutral'
            }
            onPress={() => setActiveSheet('notifications')}
            isLast
            darkMode={darkMode}
            colors={C}
          />
        </SettingsSection>

        {/* C. UBICACIÓN Y PERMISOS */}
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
            onPress={() => setActiveSheet('permissions')}
            isLast
            darkMode={darkMode}
            colors={C}
          />
        </SettingsSection>

        {/* D. AYUDA Y SOPORTE */}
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

        {/* E. ACERCA DE LA APLICACIÓN */}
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

        {/* F. VERSIÓN Y ACTUALIZACIONES */}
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

      {/* Bottom Sheet: Apariencia */}
      <SettingsBottomSheet
        visible={activeSheet === 'appearance'}
        title={isEn ? 'Appearance' : 'Apariencia'}
        subtitle={
          isEn
            ? 'By default the app adapts to your phone system theme.'
            : 'Por defecto la app sigue la apariencia actual de tu teléfono.'
        }
        icon="sliders"
        darkMode={darkMode}
        colors={C}
        onClose={() => setActiveSheet(null)}
      >
        {APPEARANCE_OPTIONS.map((opt) => {
          const selected = themeMode === opt.key;
          return (
            <Pressable
              key={opt.key}
              onPress={() => handleSelectTheme(opt.key)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={({ pressed }) => [
                styles.choiceCard,
                {
                  backgroundColor: selected
                    ? darkMode
                      ? '#102B21'
                      : '#ECFDF5'
                    : C.cardAlt,
                  borderColor: selected ? C.primaryLight : C.border,
                },
                pressed && { opacity: 0.82 },
              ]}
            >
              <View
                style={[
                  styles.choiceIconBox,
                  {
                    backgroundColor: selected
                      ? '#0F5C41'
                      : darkMode
                      ? '#1B2C25'
                      : '#E5E7EB',
                  },
                ]}
              >
                <Feather
                  name={opt.icon}
                  size={17}
                  color={selected ? '#34D399' : C.textSecondary}
                />
              </View>

              <View style={styles.choiceTextCol}>
                <Text style={[styles.choiceTitle, { color: C.text }]}>
                  {isEn ? opt.titleEn : opt.titleEs}
                </Text>
                <Text style={[styles.choiceDesc, { color: C.textSecondary }]}>
                  {isEn ? opt.descEn : opt.descEs}
                </Text>
              </View>

              <View
                style={[
                  styles.radioOuter,
                  {
                    borderColor: selected ? C.primaryLight : C.textMuted,
                    backgroundColor: selected
                      ? C.primaryLight
                      : 'transparent',
                  },
                ]}
              >
                {selected && (
                  <Feather
                    name="check"
                    size={12}
                    color={darkMode ? '#050A08' : '#FFFFFF'}
                  />
                )}
              </View>
            </Pressable>
          );
        })}
      </SettingsBottomSheet>

      {/* Bottom Sheet: Idioma */}
      <SettingsBottomSheet
        visible={activeSheet === 'language'}
        title={isEn ? 'Language' : 'Idioma'}
        subtitle={
          isEn
            ? 'Choose the language for the entire application.'
            : 'Selecciona el idioma para toda la aplicación.'
        }
        icon="globe"
        darkMode={darkMode}
        colors={C}
        onClose={() => setActiveSheet(null)}
      >
        {languagesList.map((item) => {
          const selected = language === item.code;
          return (
            <Pressable
              key={item.code}
              onPress={() => handleSelectLanguage(item.code)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={({ pressed }) => [
                styles.choiceCard,
                {
                  backgroundColor: selected
                    ? darkMode
                      ? '#102B21'
                      : '#ECFDF5'
                    : C.cardAlt,
                  borderColor: selected ? C.primaryLight : C.border,
                },
                pressed && { opacity: 0.82 },
              ]}
            >
              <View
                style={[
                  styles.langBadgeBox,
                  {
                    backgroundColor: selected
                      ? '#0F5C41'
                      : darkMode
                      ? '#1B2C25'
                      : '#E5E7EB',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.langBadgeText,
                    { color: selected ? '#34D399' : C.textSecondary },
                  ]}
                >
                  {item.code.toUpperCase()}
                </Text>
              </View>

              <View style={styles.choiceTextCol}>
                <Text style={[styles.choiceTitle, { color: C.text }]}>
                  {item.title}
                </Text>
                <Text style={[styles.choiceDesc, { color: C.textSecondary }]}>
                  {item.desc}
                </Text>
              </View>

              <View
                style={[
                  styles.radioOuter,
                  {
                    borderColor: selected ? C.primaryLight : C.textMuted,
                    backgroundColor: selected
                      ? C.primaryLight
                      : 'transparent',
                  },
                ]}
              >
                {selected && (
                  <Feather
                    name="check"
                    size={12}
                    color={darkMode ? '#050A08' : '#FFFFFF'}
                  />
                )}
              </View>
            </Pressable>
          );
        })}
      </SettingsBottomSheet>

      {/* Bottom Sheet: Notificaciones */}
      <SettingsBottomSheet
        visible={activeSheet === 'notifications'}
        title={isEn ? 'Notifications' : 'Notificaciones'}
        subtitle={
          isEn
            ? 'Enable or disable each alert category independently.'
            : 'Activa o desactiva cada categoría de alertas de forma independiente.'
        }
        icon="bell"
        darkMode={darkMode}
        colors={C}
        onClose={() => setActiveSheet(null)}
      >
        <View
          style={[
            styles.sheetCard,
            { backgroundColor: C.cardAlt, borderColor: C.border, marginBottom: 12 },
          ]}
        >
          <SettingsActionRow
            icon="shield"
            title={
              isEn
                ? 'Device notification permission'
                : 'Permiso del teléfono'
            }
            description={
              notifStatus === 'granted'
                ? isEn
                  ? 'Authorized on your device'
                  : 'Autorizado en tu dispositivo'
                : isEn
                ? 'Tap to grant system permission or open Settings'
                : 'Toca para permitir alertas o abrir Ajustes del sistema'
            }
            badgeText={notifBadge.text}
            badgeTone={notifBadge.tone}
            onPress={() => {
              void handleManageNotificationPermissions();
            }}
            isLast={activeNotifCount === NOTIFICATION_OPTIONS.length}
            darkMode={darkMode}
            colors={C}
          />
          {activeNotifCount < NOTIFICATION_OPTIONS.length && (
            <SettingsActionRow
              icon="check-circle"
              title={isEn ? 'Enable all categories' : 'Activar todas las categorías'}
              description={
                isEn
                  ? 'Turn on all 6 tourist alert types'
                  : 'Activa los 6 tipos de alertas turísticas'
              }
              badgeText={`${activeNotifCount}/6`}
              badgeTone="emerald"
              onPress={() => {
                void handleEnableAllNotifications();
              }}
              isLast
              darkMode={darkMode}
              colors={C}
            />
          )}
        </View>

        <View
          style={[
            styles.sheetCard,
            { backgroundColor: C.cardAlt, borderColor: C.border },
          ]}
        >
          {NOTIFICATION_OPTIONS.map((opt, idx) => (
            <SettingsSwitchRow
              key={opt.key}
              icon={opt.icon}
              title={isEn ? opt.titleEn : opt.titleEs}
              description={isEn ? opt.descEn : opt.descEs}
              value={notificationPrefs[opt.key]}
              onValueChange={(next) => {
                void handleToggleNotification(opt.key, next);
              }}
              isLast={idx === NOTIFICATION_OPTIONS.length - 1}
              darkMode={darkMode}
              colors={C}
            />
          ))}
        </View>
      </SettingsBottomSheet>

      {/* Bottom Sheet: Ubicación y Permisos */}
      <SettingsBottomSheet
        visible={activeSheet === 'permissions'}
        title={isEn ? 'Location & Permissions' : 'Ubicación y Permisos'}
        subtitle={
          isEn
            ? 'Manage real platform permissions for GPS and notifications.'
            : 'Gestiona los permisos reales del sistema para GPS y notificaciones.'
        }
        icon="map-pin"
        darkMode={darkMode}
        colors={C}
        onClose={() => setActiveSheet(null)}
      >
        <View
          style={[
            styles.sheetCard,
            { backgroundColor: C.cardAlt, borderColor: C.border },
          ]}
        >
          <SettingsActionRow
            icon="map-pin"
            title={
              isEn ? 'Allow location access' : 'Permitir acceso a ubicación'
            }
            description={
              isEn
                ? 'Updates local weather and enables GPS route tracking.'
                : 'Actualiza el clima local y activa la ruta GPS en mapas.'
            }
            badgeText={locationBadge.text}
            badgeTone={locationBadge.tone}
            onPress={() => {
              void handleRequestLocation();
            }}
            darkMode={darkMode}
            colors={C}
          />

          {LOCATION_PREF_OPTIONS.map((opt) => (
            <SettingsSwitchRow
              key={opt.key}
              icon={opt.icon}
              title={isEn ? opt.titleEn : opt.titleEs}
              description={isEn ? opt.descEn : opt.descEs}
              value={locationPrefs[opt.key]}
              onValueChange={(next) => {
                void handleToggleLocationPref(opt.key, next);
              }}
              darkMode={darkMode}
              colors={C}
            />
          ))}

          <SettingsActionRow
            icon="bell"
            title={
              isEn
                ? 'Manage notification permissions'
                : 'Gestionar permisos de notificaciones'
            }
            description={
              isEn
                ? 'Request or review platform notification authorization.'
                : 'Solicita o revisa la autorización del sistema operativo.'
            }
            badgeText={notifBadge.text}
            badgeTone={notifBadge.tone}
            onPress={() => {
              void handleManageNotificationPermissions();
            }}
            isLast
            darkMode={darkMode}
            colors={C}
          />
        </View>
      </SettingsBottomSheet>

      {/* Bottom Sheet: Ayuda, Acerca de, Versión */}
      <SettingsInfoModal
        topic={modalTopic}
        language={language}
        darkMode={darkMode}
        colors={C}
        onClose={() => setModalTopic(null)}
        onOpenSupport={() => setModalTopic('support')}
        onNotify={showToast}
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
  sheetCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  choiceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 15,
    borderWidth: 1,
    padding: 13,
    gap: 12,
  },
  choiceIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langBadgeBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langBadgeText: {
    fontSize: 12.5,
    fontWeight: '900',
  },
  choiceTextCol: {
    flex: 1,
  },
  choiceTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  choiceDesc: {
    fontSize: 12,
    lineHeight: 16.5,
    marginTop: 2,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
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
