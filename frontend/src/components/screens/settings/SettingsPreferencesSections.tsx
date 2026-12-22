import React from 'react';
import type {
  LanguageCode,
  PlatformPermissionStatus,
  ThemeColors,
  ThemeMode,
} from '../../types/models';
import { SettingsActionRow, SettingsSection } from './SettingsPrimitives';
import type { ActiveControlSheet } from './useSettingsController';

export interface SettingsPreferencesSectionsProps {
  isEn: boolean;
  darkMode: boolean;
  colors: ThemeColors;
  themeMode: ThemeMode;
  language: LanguageCode;
  notifStatus: PlatformPermissionStatus;
  activeNotifCount: number;
  locationBadge: { text: string; tone: 'emerald' | 'amber' | 'neutral' };
  onOpenSheet: (sheet: ActiveControlSheet) => void;
}

export default function SettingsPreferencesSections({
  isEn,
  darkMode,
  colors: C,
  themeMode,
  language,
  notifStatus,
  activeNotifCount,
  locationBadge,
  onOpenSheet,
}: SettingsPreferencesSectionsProps) {
  const appearanceLabel =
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

  const notifDesc =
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
      : 'Presiona para activar o configurar todas las alertas';

  const notifBadge =
    notifStatus === 'denied'
      ? isEn
        ? 'Blocked'
        : 'Apagadas'
      : notifStatus === 'prompt'
      ? isEn
        ? 'Enable'
        : 'Habilitar'
      : `${activeNotifCount}/6`;

  const notifTone =
    notifStatus === 'denied'
      ? 'amber'
      : notifStatus === 'prompt'
      ? 'neutral'
      : activeNotifCount > 0
      ? 'emerald'
      : 'neutral';

  return (
    <>
      <SettingsSection title={isEn ? 'Preferences' : 'Preferencias'} colors={C}>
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
          badgeText={appearanceLabel}
          badgeTone="emerald"
          onPress={() => onOpenSheet('appearance')}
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
          onPress={() => onOpenSheet('language')}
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
          description={notifDesc}
          badgeText={notifBadge}
          badgeTone={notifTone}
          onPress={() => onOpenSheet('notifications')}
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
          onPress={() => onOpenSheet('permissions')}
          isLast
          darkMode={darkMode}
          colors={C}
        />
      </SettingsSection>
    </>
  );
}
