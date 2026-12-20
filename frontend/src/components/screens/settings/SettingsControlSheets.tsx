import React, { type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import {
  APPEARANCE_OPTIONS,
  LOCATION_PREF_OPTIONS,
  NOTIFICATION_OPTIONS,
} from '../../constants/settingsContent';
import SettingsBottomSheet from './SettingsBottomSheet';
import { SettingsActionRow, SettingsSwitchRow } from './SettingsPrimitives';
import type { ActiveControlSheet } from './useSettingsController';
import type {
  LanguageCode,
  LocationPreferences,
  NotificationPreferences,
  PlatformPermissionStatus,
  ThemeColors,
  ThemeMode,
} from '../../types/models';

export interface SettingsControlSheetsProps {
  activeSheet: ActiveControlSheet;
  onClose: () => void;
  isEn: boolean;
  darkMode: boolean;
  colors: ThemeColors;
  themeMode: ThemeMode;
  language: LanguageCode;
  notificationPrefs: NotificationPreferences;
  locationPrefs: LocationPreferences;
  notifStatus: PlatformPermissionStatus;
  locationBadge: { text: string; tone: 'emerald' | 'amber' | 'neutral' };
  notifBadge: { text: string; tone: 'emerald' | 'amber' | 'neutral' };
  activeNotifCount: number;
  onSelectTheme: (mode: ThemeMode) => void;
  onSelectLanguage: (lang: LanguageCode) => void;
  onToggleNotification: (
    key: keyof NotificationPreferences,
    next: boolean
  ) => Promise<void>;
  onEnableAllNotifications: () => Promise<void>;
  onManageNotificationPermissions: () => Promise<void>;
  onRequestLocation: () => Promise<void>;
  onToggleLocationPref: (
    key: keyof LocationPreferences,
    next: boolean
  ) => Promise<void>;
}

function RadioChoiceCard({
  selected,
  title,
  description,
  leading,
  darkMode,
  colors,
  onPress,
}: {
  selected: boolean;
  title: string;
  description: string;
  leading: ReactNode;
  darkMode: boolean;
  colors: ThemeColors;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.choiceCard,
        {
          backgroundColor: selected
            ? darkMode
              ? '#102B21'
              : '#ECFDF5'
            : colors.cardAlt,
          borderColor: selected ? colors.primaryLight : colors.border,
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
        {leading}
      </View>

      <View style={styles.choiceTextCol}>
        <Text style={[styles.choiceTitle, { color: colors.text }]}>
          {title}
        </Text>
        <Text style={[styles.choiceDesc, { color: colors.textSecondary }]}>
          {description}
        </Text>
      </View>

      <View
        style={[
          styles.radioOuter,
          {
            borderColor: selected ? colors.primaryLight : colors.textMuted,
            backgroundColor: selected ? colors.primaryLight : 'transparent',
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
}

export default function SettingsControlSheets({
  activeSheet,
  onClose,
  isEn,
  darkMode,
  colors,
  themeMode,
  language,
  notificationPrefs,
  locationPrefs,
  notifStatus,
  locationBadge,
  notifBadge,
  activeNotifCount,
  onSelectTheme,
  onSelectLanguage,
  onToggleNotification,
  onEnableAllNotifications,
  onManageNotificationPermissions,
  onRequestLocation,
  onToggleLocationPref,
}: SettingsControlSheetsProps) {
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
    <>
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
        colors={colors}
        onClose={onClose}
      >
        {APPEARANCE_OPTIONS.map((opt) => {
          const selected = themeMode === opt.key;
          return (
            <RadioChoiceCard
              key={opt.key}
              selected={selected}
              title={isEn ? opt.titleEn : opt.titleEs}
              description={isEn ? opt.descEn : opt.descEs}
              leading={
                <Feather
                  name={opt.icon}
                  size={17}
                  color={selected ? '#34D399' : colors.textSecondary}
                />
              }
              darkMode={darkMode}
              colors={colors}
              onPress={() => onSelectTheme(opt.key)}
            />
          );
        })}
      </SettingsBottomSheet>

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
        colors={colors}
        onClose={onClose}
      >
        {languagesList.map((item) => {
          const selected = language === item.code;
          return (
            <RadioChoiceCard
              key={item.code}
              selected={selected}
              title={item.title}
              description={item.desc}
              leading={
                <Text
                  style={[
                    styles.langBadgeText,
                    { color: selected ? '#34D399' : colors.textSecondary },
                  ]}
                >
                  {item.code.toUpperCase()}
                </Text>
              }
              darkMode={darkMode}
              colors={colors}
              onPress={() => onSelectLanguage(item.code)}
            />
          );
        })}
      </SettingsBottomSheet>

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
        colors={colors}
        onClose={onClose}
      >
        <View
          style={[
            styles.sheetCard,
            {
              backgroundColor: colors.cardAlt,
              borderColor: colors.border,
              marginBottom: 12,
            },
          ]}
        >
          <SettingsActionRow
            icon="shield"
            title={
              isEn ? 'Device notification permission' : 'Permiso del teléfono'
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
              void onManageNotificationPermissions();
            }}
            isLast={activeNotifCount === NOTIFICATION_OPTIONS.length}
            darkMode={darkMode}
            colors={colors}
          />
          {activeNotifCount < NOTIFICATION_OPTIONS.length && (
            <SettingsActionRow
              icon="check-circle"
              title={
                isEn ? 'Enable all categories' : 'Activar todas las categorías'
              }
              description={
                isEn
                  ? 'Turn on all 6 tourist alert types'
                  : 'Activa los 6 tipos de alertas turísticas'
              }
              badgeText={`${activeNotifCount}/6`}
              badgeTone="emerald"
              onPress={() => {
                void onEnableAllNotifications();
              }}
              isLast
              darkMode={darkMode}
              colors={colors}
            />
          )}
        </View>

        <View
          style={[
            styles.sheetCard,
            { backgroundColor: colors.cardAlt, borderColor: colors.border },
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
                void onToggleNotification(opt.key, next);
              }}
              isLast={idx === NOTIFICATION_OPTIONS.length - 1}
              darkMode={darkMode}
              colors={colors}
            />
          ))}
        </View>
      </SettingsBottomSheet>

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
        colors={colors}
        onClose={onClose}
      >
        <View
          style={[
            styles.sheetCard,
            { backgroundColor: colors.cardAlt, borderColor: colors.border },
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
              void onRequestLocation();
            }}
            darkMode={darkMode}
            colors={colors}
          />

          {LOCATION_PREF_OPTIONS.map((opt) => (
            <SettingsSwitchRow
              key={opt.key}
              icon={opt.icon}
              title={isEn ? opt.titleEn : opt.titleEs}
              description={isEn ? opt.descEn : opt.descEs}
              value={locationPrefs[opt.key]}
              onValueChange={(next) => {
                void onToggleLocationPref(opt.key, next);
              }}
              darkMode={darkMode}
              colors={colors}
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
              void onManageNotificationPermissions();
            }}
            isLast
            darkMode={darkMode}
            colors={colors}
          />
        </View>
      </SettingsBottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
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
});
