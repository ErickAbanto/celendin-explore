import { requestLocationPermission } from '../../native/platformPermissions';
import type {
  LocationPreferences,
  PlatformPermissionStatus,
} from '../../types/models';
import { notifyBlockedPermission } from './settingsPermissionsHelpers';

interface LocationActionsParams {
  isEn: boolean;
  locationStatus: PlatformPermissionStatus;
  setLocationStatus: (s: PlatformPermissionStatus) => void;
  setLocationPref: (key: keyof LocationPreferences, value: boolean) => void;
  notifyLocationChanged: () => void;
  showToast: (msg: string) => void;
}

export function createLocationPermissionActions({
  isEn,
  locationStatus,
  setLocationStatus,
  setLocationPref,
  notifyLocationChanged,
  showToast,
}: LocationActionsParams) {
  const handleRequestLocation = async () => {
    if (locationStatus === 'granted') {
      notifyBlockedPermission({
        isEn,
        webMessage: isEn
          ? 'Location is allowed in your browser settings.'
          : 'La ubicación está permitida en tu navegador.',
        nativeTitle: isEn ? 'Location Permission Active' : 'Permiso de ubicación activo',
        nativeMessage: isEn
          ? 'To revoke location access, manage permissions from your device system settings.'
          : 'Para modificar o revocar el acceso a ubicación, gestiona el permiso en los ajustes del sistema.',
        cancelText: isEn ? 'Close' : 'Cerrar',
        showToast,
      });
      return;
    }

    const res = await requestLocationPermission(isEn);
    setLocationStatus(res.status);
    if (res.status === 'granted') {
      notifyLocationChanged();
      showToast(isEn ? 'Location access granted' : 'Acceso a ubicación concedido');
    } else if (res.needsSystemSettings) {
      notifyBlockedPermission({
        isEn,
        webMessage: isEn
          ? 'Location permission is blocked in your browser.'
          : 'El permiso de ubicación está bloqueado en el navegador.',
        nativeTitle: isEn ? 'Location Permission' : 'Permiso de ubicación',
        nativeMessage: isEn
          ? 'Enable location permission in your device system settings.'
          : 'Activa el permiso de ubicación desde los ajustes de tu dispositivo.',
        cancelText: isEn ? 'Cancel' : 'Cancelar',
        showToast,
      });
    } else {
      showToast(
        res.status === 'unavailable'
          ? isEn
            ? 'Location service is unavailable on this device.'
            : 'El servicio de ubicación no está disponible en este dispositivo.'
          : isEn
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
    showToast(
      next && locationStatus !== 'granted' && locationStatus !== 'system_settings'
        ? isEn
          ? 'Saved. Allow location access above to enable this feature.'
          : 'Guardado. Permite el acceso a ubicación arriba para activar esta función.'
        : isEn
        ? 'Location preference saved'
        : 'Preferencia de ubicación guardada'
    );
  };

  return { handleRequestLocation, handleToggleLocationPref };
}
