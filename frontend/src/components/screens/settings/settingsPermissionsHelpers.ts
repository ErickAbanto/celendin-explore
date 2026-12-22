import { Alert, Platform } from 'react-native';
import { openSystemPermissionSettings } from '../../native/platformPermissions';
import type { PlatformPermissionStatus } from '../../types/models';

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

export function promptOpenSettingsAlert(
  title: string,
  message: string,
  cancelText: string,
  isEn: boolean
) {
  Alert.alert(title, message, [
    { text: cancelText, style: 'cancel' },
    {
      text: isEn ? 'Open Settings' : 'Abrir ajustes',
      onPress: () => {
        void openSystemPermissionSettings();
      },
    },
  ]);
}

export function notifyBlockedPermission(params: {
  isEn: boolean;
  webMessage: string;
  nativeTitle: string;
  nativeMessage: string;
  cancelText: string;
  showToast: (msg: string) => void;
}) {
  if (Platform.OS === 'web') {
    params.showToast(params.webMessage);
    return;
  }
  promptOpenSettingsAlert(
    params.nativeTitle,
    params.nativeMessage,
    params.cancelText,
    params.isEn
  );
}
