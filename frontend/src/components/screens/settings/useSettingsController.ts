import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, Platform } from 'react-native';
import { NOTIFICATION_OPTIONS } from '../../constants/settingsContent';
import {
  checkLocationPermission,
  checkNotificationPermission,
  openSystemPermissionSettings,
  requestLocationPermission,
  requestNotificationPermission,
  sendLocalNotification,
} from '../../native/platformPermissions';
import type {
  LanguageCode,
  LocationPreferences,
  NotificationPreferences,
  PlatformPermissionStatus,
  ThemeMode,
} from '../../types/models';

export type ActiveControlSheet =
  | 'appearance'
  | 'language'
  | 'notifications'
  | 'permissions'
  | null;

export function formatPermissionBadge(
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
  const [locationStatus, setLocationStatus] =
    useState<PlatformPermissionStatus>('prompt');
  const [notifStatus, setNotifStatus] =
    useState<PlatformPermissionStatus>('prompt');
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
      if (state === 'active') void refreshPlatformPermissions();
    });
    return () => sub.remove();
  }, [refreshPlatformPermissions]);

  const promptOpenSettingsAlert = (title: string, message: string, cancelText: string) => {
    Alert.alert(title, message, [
      { text: cancelText, style: 'cancel' },
      {
        text: isEn ? 'Open Settings' : 'Abrir ajustes',
        onPress: () => {
          void openSystemPermissionSettings();
        },
      },
    ]);
  };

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
        promptOpenSettingsAlert(
          isEn ? 'Notification Permissions' : 'Permisos de notificaciones',
          isEn
            ? 'Manage notification permissions in your device system settings.'
            : 'Administra los permisos de notificaciones en los ajustes del sistema.',
          isEn ? 'Cancel' : 'Cancelar'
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
        promptOpenSettingsAlert(
          isEn ? 'Enable Notifications' : 'Habilitar notificaciones',
          isEn
            ? 'System notifications are off for this app. Open Android/iOS settings to enable them.'
            : 'Las notificaciones del sistema están apagadas para esta app. Abre los ajustes del teléfono para habilitarlas.',
          isEn ? 'Later' : 'Después'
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
      promptOpenSettingsAlert(
        isEn ? 'Location Permission Active' : 'Permiso de ubicación activo',
        isEn
          ? 'To revoke location access, manage permissions from your device system settings.'
          : 'Para modificar o revocar el acceso a ubicación, gestiona el permiso en los ajustes del sistema.',
        isEn ? 'Close' : 'Cerrar'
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
        promptOpenSettingsAlert(
          isEn ? 'Location Permission' : 'Permiso de ubicación',
          isEn
            ? 'Enable location permission in your device system settings.'
            : 'Activa el permiso de ubicación desde los ajustes de tu dispositivo.',
          isEn ? 'Cancel' : 'Cancelar'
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
        isEn
          ? 'Location preference saved'
          : 'Preferencia de ubicación guardada'
      );
    }
  };

  return {
    locationStatus,
    notifStatus,
    activeSheet,
    setActiveSheet,
    toastMsg,
    showToast,
    handleSelectTheme,
    handleSelectLanguage,
    handleToggleNotification,
    handleEnableAllNotifications,
    handleRequestLocation,
    handleToggleLocationPref,
    handleManageNotificationPermissions,
  };
}
