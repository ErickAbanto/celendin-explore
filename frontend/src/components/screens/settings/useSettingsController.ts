import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  LanguageCode,
  LocationPreferences,
  NotificationPreferences,
  ThemeMode,
} from '../../types/models';
import { formatPermissionBadge } from './settingsPermissionsHelpers';
import { useSettingsPermissions } from './useSettingsPermissions';

export { formatPermissionBadge };

export type ActiveControlSheet =
  | 'appearance'
  | 'language'
  | 'notifications'
  | 'permissions'
  | null;

export interface UseSettingsControllerParams {
  isEn: boolean;
  language: LanguageCode;
  setThemeMode: (mode: ThemeMode) => void;
  setLanguage: (lang: LanguageCode) => void;
  setNotificationPref: (
    key: keyof NotificationPreferences,
    value: boolean
  ) => void;
  setLocationPref: (key: keyof LocationPreferences, value: boolean) => void;
  notifyLocationChanged: () => void;
}

export function useSettingsController({
  isEn,
  language,
  setThemeMode,
  setLanguage,
  setNotificationPref,
  setLocationPref,
  notifyLocationChanged,
}: UseSettingsControllerParams) {
  const [activeSheet, setActiveSheet] = useState<ActiveControlSheet>(null);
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

  const permissions = useSettingsPermissions({
    isEn,
    showToast,
    setNotificationPref,
    setLocationPref,
    notifyLocationChanged,
  });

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

  return {
    ...permissions,
    activeSheet,
    setActiveSheet,
    toastMsg,
    showToast,
    handleSelectTheme,
    handleSelectLanguage,
  };
}
