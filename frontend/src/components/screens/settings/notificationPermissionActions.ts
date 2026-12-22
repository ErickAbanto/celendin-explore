import { Alert, Platform } from 'react-native';
import { NOTIFICATION_OPTIONS } from '../../constants/settingsContent';
import {
  openSystemPermissionSettings,
  requestNotificationPermission,
  sendLocalNotification,
} from '../../native/platformPermissions';
import type {
  NotificationPreferences,
  PlatformPermissionStatus,
} from '../../types/models';
import {
  notifyBlockedPermission,
  promptOpenSettingsAlert,
} from './settingsPermissionsHelpers';

interface NotificationActionsParams {
  isEn: boolean;
  notifStatus: PlatformPermissionStatus;
  setNotifStatus: (s: PlatformPermissionStatus) => void;
  setNotificationPref: (
    key: keyof NotificationPreferences,
    value: boolean
  ) => void;
  showToast: (msg: string) => void;
}

export function createNotificationPermissionActions({
  isEn,
  notifStatus,
  setNotifStatus,
  setNotificationPref,
  showToast,
}: NotificationActionsParams) {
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
            onPress: () =>
              void sendLocalNotification(
                'Explora Celendín',
                isEn
                  ? 'Notifications are enabled and working properly.'
                  : 'Las notificaciones están activadas y funcionando correctamente.'
              ),
          },
          {
            text: isEn ? 'Open Settings' : 'Abrir ajustes',
            onPress: () => void openSystemPermissionSettings(),
          },
        ]
      );
      return;
    }

    const res = await requestNotificationPermission(isEn);
    setNotifStatus(res.status);
    if (res.status === 'granted') {
      showToast(
        isEn ? 'Notification permission active' : 'Permiso de notificaciones activo'
      );
    } else if (res.needsSystemSettings) {
      notifyBlockedPermission({
        isEn,
        webMessage: isEn
          ? 'Notifications are blocked in your browser settings.'
          : 'Las notificaciones están bloqueadas en el navegador.',
        nativeTitle: isEn ? 'Notification Permissions' : 'Permisos de notificaciones',
        nativeMessage: isEn
          ? 'Manage notification permissions in your device system settings.'
          : 'Administra los permisos de notificaciones en los ajustes del sistema.',
        cancelText: isEn ? 'Cancel' : 'Cancelar',
        showToast,
      });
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
    if (next && notifStatus !== 'granted' && notifStatus !== 'system_settings') {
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
          isEn ? 'Later' : 'Después',
          isEn
        );
        return;
      }
    }
    showToast(
      isEn ? 'Notification preference saved' : 'Preferencia de notificación guardada'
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
        isEn ? 'All notification categories enabled' : 'Todas las notificaciones activadas'
      );
    }
  };

  return {
    handleManageNotificationPermissions,
    handleToggleNotification,
    handleEnableAllNotifications,
  };
}
