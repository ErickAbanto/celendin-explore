import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import {
  checkLocationPermission,
  checkNotificationPermission,
} from '../../native/platformPermissions';
import type {
  LocationPreferences,
  NotificationPreferences,
  PlatformPermissionStatus,
} from '../../types/models';
import { createLocationPermissionActions } from './locationPermissionActions';
import { createNotificationPermissionActions } from './notificationPermissionActions';

export interface UseSettingsPermissionsParams {
  isEn: boolean;
  showToast: (msg: string) => void;
  setNotificationPref: (
    key: keyof NotificationPreferences,
    value: boolean
  ) => void;
  setLocationPref: (key: keyof LocationPreferences, value: boolean) => void;
  notifyLocationChanged: () => void;
}

export function useSettingsPermissions({
  isEn,
  showToast,
  setNotificationPref,
  setLocationPref,
  notifyLocationChanged,
}: UseSettingsPermissionsParams) {
  const [locationStatus, setLocationStatus] =
    useState<PlatformPermissionStatus>('prompt');
  const [notifStatus, setNotifStatus] =
    useState<PlatformPermissionStatus>('prompt');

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

  const notifActions = createNotificationPermissionActions({
    isEn,
    notifStatus,
    setNotifStatus,
    setNotificationPref,
    showToast,
  });

  const locationActions = createLocationPermissionActions({
    isEn,
    locationStatus,
    setLocationStatus,
    setLocationPref,
    notifyLocationChanged,
    showToast,
  });

  return {
    locationStatus,
    notifStatus,
    ...notifActions,
    ...locationActions,
  };
}
