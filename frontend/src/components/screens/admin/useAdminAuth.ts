import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ApiError,
  authApi,
  clearInMemoryCsrfToken,
  setAuthFailureListener,
} from '../../services/api';
import type { AdminStatusNotice } from './AdminStatusOverlay';
import type { AdminSessionUserDTO, AdminStatsDTO } from '@shared/types';

const ADMIN_REMEMBER_KEY = '@celendin_explore_admin_remember_v1';

export type AdminAuthState =
  | 'checking'
  | 'unauthenticated'
  | 'forbidden'
  | 'authenticated';

export interface UseAdminAuthOptions {
  adminVisible: boolean;
  setAdminVisible: (visible: boolean) => void;
  onModalReset: () => void;
}

export function useAdminAuth({
  adminVisible,
  setAdminVisible,
  onModalReset,
}: UseAdminAuthOptions) {
  const [authState, setAuthState] = useState<AdminAuthState>('checking');
  const [adminUser, setAdminUser] = useState<AdminSessionUserDTO | null>(null);
  const [adminStats, setAdminStats] = useState<AdminStatsDTO | null>(null);
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [authError, setAuthError] = useState('');
  const [statusNotice, setStatusNotice] = useState<AdminStatusNotice | null>(
    null
  );
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const isUnlocked = authState === 'authenticated';
  const isUnlockedRef = useRef(false);
  isUnlockedRef.current = isUnlocked;
  const wasVisibleRef = useRef(false);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onModalResetRef = useRef(onModalReset);
  onModalResetRef.current = onModalReset;

  const showStatusNotice = useCallback(
    (notice: AdminStatusNotice, durationMs = 4000) => {
      setStatusNotice(notice);
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = setTimeout(() => {
        setStatusNotice(null);
      }, durationMs);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!adminVisible) {
      setAuthFailureListener(null);
      return;
    }

    let cancelled = false;
    setAuthState('checking');
    setAdminUser(null);
    setAdminStats(null);
    setPasswordInput('');
    setShowPassword(false);
    setAuthError('');
    setStatusNotice(null);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    onModalResetRef.current();

    setAuthFailureListener((status, message) => {
      if (cancelled) return;
      setAdminUser(null);
      setAdminStats(null);
      setAuthState(status === 403 ? 'forbidden' : 'unauthenticated');
      setAuthError(
        message ||
          (status === 403
            ? 'Acceso denegado (403).'
            : 'Tu sesión expiró. Inicia sesión nuevamente.')
      );
    });

    (async () => {
      try {
        const storedRemember = await AsyncStorage.getItem(
          ADMIN_REMEMBER_KEY
        ).catch(() => null);
        if (!cancelled && storedRemember) {
          try {
            const parsed = JSON.parse(storedRemember) as {
              rememberMe?: boolean;
              email?: string;
            };
            if (parsed.rememberMe) {
              setRememberMe(true);
              if (typeof parsed.email === 'string' && parsed.email) {
                setEmailInput(parsed.email);
              }
            }
          } catch {
            // Ignora formato inválido
          }
        }

        const status = await authApi.getSession();
        if (cancelled) return;
        if (status.authenticated && status.user?.role === 'admin') {
          setAdminUser(status.user);
          setAuthState('authenticated');
          showStatusNotice({
            type: 'welcome',
            title: '¡Bienvenido al Panel de Administrador!',
            subtitle:
              'Celendín Explore · Ya puedes gestionar lugares, directorio y ajustes.',
          });
          const stats = await authApi.getAdminStats().catch(() => null);
          if (!cancelled && stats) setAdminStats(stats);
        } else {
          setAuthState('unauthenticated');
        }
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 403) {
          setAuthState('forbidden');
          setAuthError(err.message);
        } else {
          setAuthState('unauthenticated');
        }
      }
    })();

    return () => {
      cancelled = true;
      setAuthFailureListener(null);
    };
  }, [adminVisible]);

  const handleLoginAdmin = async () => {
    const email = emailInput.trim().toLowerCase();
    if (!email || !passwordInput) {
      setAuthError('Ingresa tu correo y contraseña administrativa.');
      return;
    }

    setAuthSubmitting(true);
    setAuthError('');
    try {
      const res = await authApi.login({
        email,
        password: passwordInput,
        rememberMe,
      });
      if (res.user.role !== 'admin') {
        setAuthState('forbidden');
        setAuthError('Credenciales incorrectas.');
        return;
      }
      setAdminUser(res.user);
      setAuthState('authenticated');
      setPasswordInput('');
      showStatusNotice({
        type: 'welcome',
        title: '¡Bienvenido al Panel de Administrador!',
        subtitle:
          'Celendín Explore · Acceso autorizado para gestionar la aplicación.',
      });
      if (rememberMe) {
        void AsyncStorage.setItem(
          ADMIN_REMEMBER_KEY,
          JSON.stringify({ rememberMe: true, email })
        ).catch(() => undefined);
      } else {
        void AsyncStorage.removeItem(ADMIN_REMEMBER_KEY).catch(() => undefined);
      }
      const stats = await authApi.getAdminStats().catch(() => null);
      if (stats) setAdminStats(stats);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 403) setAuthState('forbidden');
        setAuthError(
          err.status === 401 || err.status === 403
            ? 'Credenciales incorrectas.'
            : err.message
        );
      } else {
        setAuthError('No se pudo conectar con el servidor.');
      }
      setPasswordInput('');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogoutAdmin = useCallback(
    async (silent = false) => {
      try {
        await authApi.logout();
      } catch {
        // Limpia estado local igualmente
      } finally {
        isUnlockedRef.current = false;
        clearInMemoryCsrfToken();
        setAdminUser(null);
        setAdminStats(null);
        if (!rememberMe) {
          setEmailInput('');
          void AsyncStorage.removeItem(ADMIN_REMEMBER_KEY).catch(
            () => undefined
          );
        }
        setPasswordInput('');
        setAuthError('');
        setAuthState('unauthenticated');
        if (silent) {
          setStatusNotice(null);
        } else {
          showStatusNotice({
            type: 'logout',
            title: 'Sesión cerrada exitosamente',
            subtitle:
              'Tu sesión administrativa en Celendín Explore se cerró de forma segura.',
          });
        }
      }
    },
    [rememberMe, showStatusNotice]
  );

  const handleClosePanel = useCallback(() => {
    if (isUnlockedRef.current && !rememberMe) {
      void handleLogoutAdmin(true);
    }
    setAdminVisible(false);
  }, [handleLogoutAdmin, rememberMe, setAdminVisible]);

  useEffect(() => {
    if (adminVisible) {
      wasVisibleRef.current = true;
      return;
    }
    if (wasVisibleRef.current) {
      wasVisibleRef.current = false;
      if (isUnlockedRef.current && !rememberMe) {
        void handleLogoutAdmin(true);
      }
    }
  }, [adminVisible, handleLogoutAdmin, rememberMe]);

  useEffect(() => {
    if (
      Platform.OS !== 'web' ||
      typeof window === 'undefined' ||
      !isUnlocked ||
      rememberMe
    ) {
      return;
    }
    const handlePageHide = () => {
      if (isUnlockedRef.current) {
        isUnlockedRef.current = false;
        void authApi.logout().catch(() => undefined);
        clearInMemoryCsrfToken();
      }
    };
    window.addEventListener('pagehide', handlePageHide);
    return () => window.removeEventListener('pagehide', handlePageHide);
  }, [isUnlocked, rememberMe]);

  return {
    authState,
    isUnlocked,
    adminUser,
    adminStats,
    emailInput,
    setEmailInput,
    passwordInput,
    setPasswordInput,
    showPassword,
    setShowPassword,
    rememberMe,
    setRememberMe,
    authError,
    setAuthError,
    statusNotice,
    setStatusNotice,
    authSubmitting,
    handleLoginAdmin,
    handleLogoutAdmin,
    handleClosePanel,
  };
}
