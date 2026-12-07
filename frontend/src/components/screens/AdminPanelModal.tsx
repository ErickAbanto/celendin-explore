import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import {
  EMPTY_BUS_FORM,
  EMPTY_DIR_FORM,
  EMPTY_PLACE_FORM,
  EMPTY_SOS_FORM,
  IMAGE_URL_REGEX,
  ROUTE_TABS,
} from '../constants/adminDefaults';
import {
  ApiError,
  authApi,
  clearInMemoryCsrfToken,
  setAuthFailureListener,
} from '../services/api';
import { getColors } from '../styles/theme';
import { useSavedPlaces } from '../store/SavedPlacesContext';
import AdminPinLock from './admin/AdminPinLock';
import AdminEntityList from './admin/AdminEntityList';
import AdminEntityDetail from './admin/AdminEntityDetail';
import AdminImagePicker from './admin/AdminImagePicker';
import PlaceForm from './admin/forms/PlaceForm';
import DirectoryForm from './admin/forms/DirectoryForm';
import EmergencyForm from './admin/forms/EmergencyForm';
import TransportForm from './admin/forms/TransportForm';
import type { AdminSessionUserDTO, AdminStatsDTO } from '@shared/types';
import type {
  ActionResult,
  AdminEntityUnion,
  AdminMode,
  AdminTab,
  BusFormState,
  DirFormState,
  DirectoryItemDTO,
  EmergencyNumberDTO,
  PerfilSubTab,
  PlaceDTO,
  PlaceFormState,
  SosFormState,
  TransportAgencyDTO,
} from '../types/models';

const ADMIN_REMEMBER_KEY = '@celendin_explore_admin_remember_v1';

type AdminAuthState =
  | 'checking'
  | 'unauthenticated'
  | 'forbidden'
  | 'authenticated';

export default function AdminPanelModal() {
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [tempLinkText, setTempLinkText] = useState('');

  const {
    places,
    directoryItems,
    emergencyNumbers,
    busAgencies,
    savedPlaces,
    toggleSaved,
    addNewPlace,
    editPlace,
    removePlace,
    addNewDirectoryItem,
    editDirectoryItem,
    removeDirectoryItem,
    addEmergencyNumber,
    editEmergencyNumber,
    removeEmergencyNumber,
    addBusAgency,
    editBusAgency,
    removeBusAgency,
    adminVisible,
    setAdminVisible,
    adminInitialTab,
    openOfflineMap,
    darkMode,
  } = useSavedPlaces();

  const C = getColors(darkMode);
  const [activeTab, setActiveTab] = useState<AdminTab>('places');
  const [perfilSubTab, setPerfilSubTab] = useState<PerfilSubTab>('emergencias');
  const [mode, setMode] = useState<AdminMode>('list');
  const [authState, setAuthState] = useState<AdminAuthState>('checking');
  const [adminUser, setAdminUser] = useState<AdminSessionUserDTO | null>(null);
  const [adminStats, setAdminStats] = useState<AdminStatsDTO | null>(null);
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewingItem, setViewingItem] = useState<AdminEntityUnion | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const isUnlocked = authState === 'authenticated';
  const isUnlockedRef = useRef(false);
  isUnlockedRef.current = isUnlocked;
  const wasVisibleRef = useRef(false);

  const [placeForm, setPlaceForm] = useState<PlaceFormState>(EMPTY_PLACE_FORM);
  const [dirForm, setDirForm] = useState<DirFormState>(EMPTY_DIR_FORM);
  const [sosForm, setSosForm] = useState<SosFormState>(EMPTY_SOS_FORM);
  const [busForm, setBusForm] = useState<BusFormState>(EMPTY_BUS_FORM);

  const [formError, setFormError] = useState('');
  const [listError, setListError] = useState('');
  const [saving, setSaving] = useState(false);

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

    const initial: AdminTab =
      adminInitialTab === 'places' ||
      adminInitialTab === 'directory' ||
      adminInitialTab === 'perfil'
        ? adminInitialTab
        : 'places';
    setActiveTab(initial);
    setPerfilSubTab('emergencias');
    setMode('list');
    setEditingId(null);
    setViewingItem(null);
    setConfirmDeleteId(null);
    setFormError('');
    setSearchQuery('');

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
            // Ignora formato inválido en almacenamiento local
          }
        }

        const status = await authApi.getSession();
        if (cancelled) return;
        if (status.authenticated && status.user?.role === 'admin') {
          setAdminUser(status.user);
          setAuthState('authenticated');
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
  }, [adminVisible, adminInitialTab]);

  const handleLoginAdmin = async () => {
    const email = emailInput.trim().toLowerCase();
    if (!email || !passwordInput) {
      setAuthError('Ingresa tu correo y contraseña administrativa.');
      return;
    }

    setAuthSubmitting(true);
    setAuthError('');
    try {
      const res = await authApi.login({ email, password: passwordInput, rememberMe });
      if (res.user.role !== 'admin') {
        setAuthState('forbidden');
        setAuthError('Acceso denegado: rol insuficiente.');
        return;
      }
      setAdminUser(res.user);
      setAuthState('authenticated');
      setPasswordInput('');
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
        setAuthError(err.message);
      } else {
        setAuthError('No se pudo conectar con el servidor de autenticación.');
      }
      setPasswordInput('');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogoutAdmin = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Ignora errores de red al cerrar sesión; se limpia el estado local igualmente
    } finally {
      isUnlockedRef.current = false;
      clearInMemoryCsrfToken();
      setAdminUser(null);
      setAdminStats(null);
      if (!rememberMe) {
        setEmailInput('');
        void AsyncStorage.removeItem(ADMIN_REMEMBER_KEY).catch(() => undefined);
      }
      setPasswordInput('');
      setAuthError('');
      setAuthState('unauthenticated');
    }
  }, [rememberMe]);

  const handleClosePanel = useCallback(() => {
    if (isUnlockedRef.current && !rememberMe) {
      void handleLogoutAdmin();
    }
    setAdminVisible(false);
  }, [handleLogoutAdmin, rememberMe, setAdminVisible]);

  // Cierra sesión automáticamente si el panel se oculta/cierra sin "Recordarme"
  useEffect(() => {
    if (adminVisible) {
      wasVisibleRef.current = true;
      return;
    }
    if (wasVisibleRef.current) {
      wasVisibleRef.current = false;
      if (isUnlockedRef.current && !rememberMe) {
        void handleLogoutAdmin();
      }
    }
  }, [adminVisible, handleLogoutAdmin, rememberMe]);

  // En navegador web, cierra sesión al abandonar la pestaña solo si no marcó "Recordarme"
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

  const currentSourceList = useMemo<AdminEntityUnion[]>(() => {
    if (activeTab === 'places') return places;
    if (activeTab === 'directory') return directoryItems;
    if (activeTab === 'perfil') {
      if (perfilSubTab === 'emergencias') return emergencyNumbers;
      if (perfilSubTab === 'transporte') return busAgencies;
      return savedPlaces;
    }
    return [];
  }, [
    activeTab,
    perfilSubTab,
    places,
    directoryItems,
    emergencyNumbers,
    busAgencies,
    savedPlaces,
  ]);

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return currentSourceList;
    return currentSourceList.filter((item) => {
      const text = [
        'nombre' in item ? item.nombre : undefined,
        'titulo' in item ? item.titulo : undefined,
        'empresa' in item ? item.empresa : undefined,
        'categoria' in item ? item.categoria : undefined,
        'etiqueta' in item ? item.etiqueta : undefined,
        'ubicacion' in item ? item.ubicacion : undefined,
        'direccionCorta' in item ? item.direccionCorta : undefined,
        'direccion' in item ? item.direccion : undefined,
        'ruta' in item ? item.ruta : undefined,
        'terminal' in item ? item.terminal : undefined,
        'detalle' in item ? item.detalle : undefined,
        'numero' in item ? item.numero : undefined,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return text.includes(q);
    });
  }, [currentSourceList, searchQuery]);

  const handleOpenCreate = () => {
    setEditingId(null);
    setFormError('');
    setUploadedFileName('');
    setShowLinkInput(false);
    setTempLinkText('');
    if (activeTab === 'places') setPlaceForm(EMPTY_PLACE_FORM);
    else if (activeTab === 'directory') setDirForm(EMPTY_DIR_FORM);
    else if (activeTab === 'perfil') {
      if (perfilSubTab === 'emergencias') setSosForm(EMPTY_SOS_FORM);
      else if (perfilSubTab === 'transporte') setBusForm(EMPTY_BUS_FORM);
    }
    setMode('form');
  };

  const handleOpenEdit = (item: AdminEntityUnion) => {
    setEditingId(item.id);
    setFormError('');
    setUploadedFileName('');
    const existingImg =
      'imagen' in item ? String(item.imagen || '').trim() : '';
    const isExistingUrl = IMAGE_URL_REGEX.test(existingImg);
    setShowLinkInput(isExistingUrl);
    setTempLinkText(isExistingUrl ? existingImg : '');

    if (
      activeTab === 'places' ||
      (activeTab === 'perfil' && perfilSubTab === 'favoritos')
    ) {
      if (activeTab === 'perfil') setActiveTab('places');
      const p = item as PlaceDTO;
      setPlaceForm({
        nombre: p.nombre || '',
        categoria: p.categoria || 'Naturaleza',
        esExperienciaHoy: p.esExperienciaHoy === true,
        ubicacion: p.ubicacion || p.direccionCorta || '',
        direccionCorta: p.direccionCorta || p.ubicacion || '',
        distanciaCorta: p.distanciaCorta || 'Centro',
        altitudTexto: p.altitudTexto || '2,625 m',
        precioTexto: p.precioTexto || 'Libre',
        horario: p.horario || '8:00 am – 5:00 pm',
        tiempoEstimado: p.tiempoEstimado || p.horario || '45 min',
        llevar: p.tips?.llevar || 'Calzado cómodo, agua y cámara.',
        mejorHorario:
          p.tips?.mejorHorario || p.horario || '8:00 am – 5:00 pm',
        dificultad: p.tips?.dificultad || 'Fácil – Moderada',
        desc: p.desc || '',
        imagen: p.imagen || '',
        mapEmbedUrl: p.mapEmbedUrl || '',
        lat:
          p.lat != null && Number.isFinite(Number(p.lat))
            ? String(p.lat)
            : '',
        lng:
          p.lng != null && Number.isFinite(Number(p.lng))
            ? String(p.lng)
            : '',
        mapsQuery: p.mapsQuery || '',
      });
    } else if (activeTab === 'directory') {
      const d = item as DirectoryItemDTO;
      setDirForm({
        nombre: d.nombre || '',
        categoria: d.categoria || 'Gastronomía',
        especialidad: d.especialidad || '',
        direccion: d.direccion || '',
        rangoPrecio: d.rangoPrecio || 'S/ 15 - S/ 45',
        telefono: d.telefono || '',
        imagen: d.imagen || '',
      });
    } else if (activeTab === 'perfil') {
      if (perfilSubTab === 'emergencias') {
        const e = item as EmergencyNumberDTO;
        setSosForm({
          titulo: e.titulo || '',
          numero: e.numero || '',
          detalle: e.detalle || '',
        });
      } else if (perfilSubTab === 'transporte') {
        const b = item as TransportAgencyDTO;
        setBusForm({
          tipo: b.tipo || 'buses',
          empresa: b.empresa || '',
          ruta: b.ruta || '',
          terminal: b.terminal || '',
        });
      }
    }
    setMode('form');
  };

  const handleSaveForm = async () => {
    if (saving) return;
    setFormError('');

    const activeImageVal =
      activeTab === 'places'
        ? (placeForm.imagen || '').trim()
        : activeTab === 'directory'
        ? (dirForm.imagen || '').trim()
        : '';

    const reportFormError = (msg: string) => {
      setFormError(msg);
      if (Platform.OS !== 'web') {
        Alert.alert('No se pudo guardar', msg);
      }
    };

    if (
      activeImageVal &&
      !activeImageVal.startsWith('data:image/') &&
      !IMAGE_URL_REGEX.test(activeImageVal)
    ) {
      reportFormError(
        'El link de la imagen debe empezar con http:// o https://, o sube un archivo desde tu dispositivo.'
      );
      return;
    }

    if (activeTab === 'places') {
      const hasAnyCoord =
        placeForm.lat.trim() !== '' || placeForm.lng.trim() !== '';
      if (hasAnyCoord) {
        const parsedLat = parseFloat(placeForm.lat);
        const parsedLng = parseFloat(placeForm.lng);
        if (
          Number.isNaN(parsedLat) ||
          Number.isNaN(parsedLng) ||
          Math.abs(parsedLat) > 90 ||
          Math.abs(parsedLng) > 180
        ) {
          reportFormError(
            'Latitud y longitud deben ser números válidos (ej. -6.8659, -78.1449).'
          );
          return;
        }
      }
    }

    setSaving(true);
    let res: ActionResult<unknown> = { ok: true };
    try {
      if (activeTab === 'places') {
        const payload = { ...placeForm, imagen: activeImageVal };
        res = editingId
          ? await editPlace(editingId, payload)
          : await addNewPlace(payload);
      } else if (activeTab === 'directory') {
        const payload = { ...dirForm, imagen: activeImageVal };
        res = editingId
          ? await editDirectoryItem(editingId, payload)
          : await addNewDirectoryItem(payload);
      } else if (activeTab === 'perfil') {
        if (perfilSubTab === 'emergencias') {
          res = editingId
            ? await editEmergencyNumber(editingId, sosForm)
            : await addEmergencyNumber(sosForm);
        } else if (perfilSubTab === 'transporte') {
          res = editingId
            ? await editBusAgency(editingId, busForm)
            : await addBusAgency(busForm);
        }
      }
    } finally {
      setSaving(false);
    }

    if (!res.ok) {
      reportFormError(res.error || 'Completa los campos obligatorios.');
      return;
    }

    const createdNewPlaceId =
      activeTab === 'places' && !editingId && res.place?.id
        ? res.place.id
        : null;

    setMode('list');
    setEditingId(null);

    if (createdNewPlaceId) {
      handleClosePanel();
      openOfflineMap(createdNewPlaceId);
    }
  };

  const handleConfirmDelete = async (id: string) => {
    setListError('');
    let res: ActionResult = { ok: true };
    if (activeTab === 'places') res = await removePlace(id);
    else if (activeTab === 'directory') res = await removeDirectoryItem(id);
    else if (activeTab === 'perfil') {
      if (perfilSubTab === 'emergencias') res = await removeEmergencyNumber(id);
      else if (perfilSubTab === 'transporte') res = await removeBusAgency(id);
      else if (perfilSubTab === 'favoritos') toggleSaved(id);
    }

    setConfirmDeleteId(null);
    if (!res.ok) {
      setListError(res.error || 'No se pudo eliminar el registro.');
      return;
    }
    if (viewingItem?.id === id) {
      setViewingItem(null);
      setMode('list');
    }
  };

  function renderImagePickerFor<T extends { imagen: string }>(
    form: T,
    setForm: Dispatch<SetStateAction<T>>
  ) {
    return (
      <AdminImagePicker
        imagen={form.imagen}
        uploadedFileName={uploadedFileName}
        showLinkInput={showLinkInput}
        tempLinkText={tempLinkText}
        colors={C}
        onChangeImagen={(nextImg) =>
          setForm((p) => ({ ...p, imagen: nextImg }))
        }
        onSetUploadedFileName={setUploadedFileName}
        onSetShowLinkInput={setShowLinkInput}
        onSetTempLinkText={setTempLinkText}
        onError={setFormError}
      />
    );
  }

  const showAddButton = !(activeTab === 'perfil' && perfilSubTab === 'favoritos');

  return (
    <Modal
      visible={adminVisible}
      animationType="slide"
      onRequestClose={handleClosePanel}
    >
      <SafeAreaProvider>
        <SafeAreaView edges={['top']} style={styles.modalSafeTop} />
        <KeyboardAvoidingView
          style={[styles.container, { backgroundColor: C.background }]}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={[styles.header, { paddingTop: 10 }]}>
          <View style={styles.headerTopRow}>
            <View style={styles.adminBadge}>
              <Ionicons name="shield-checkmark" size={12} color="#111827" />
              <Text style={styles.adminBadgeText}>MODO ADMINISTRADOR</Text>
            </View>

            {isUnlocked ? (
              <Pressable
                style={styles.logoutBtn}
                accessibilityLabel="Cerrar sesión"
                onPress={() => {
                  void handleLogoutAdmin();
                }}
              >
                <Ionicons name="log-out-outline" size={15} color="#FFFFFF" />
                <Text style={styles.logoutBtnText}>Cerrar sesión</Text>
              </Pressable>
            ) : (
              <Pressable
                style={styles.closeBtn}
                onPress={handleClosePanel}
              >
                <Ionicons name="close" size={16} color="#FFFFFF" />
                <Text style={styles.closeBtnText}>Salir</Text>
              </Pressable>
            )}
          </View>

          <View style={styles.headerSecondRow}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Panel de Control
            </Text>
          </View>

          {isUnlocked && adminStats && (
            <View style={styles.statsStrip}>
              <Text style={styles.statsText}>
                {adminUser?.email} · {adminStats.placesCount} lugares ·{' '}
                {adminStats.directoryCount} directorio · {adminStats.totalReviews}{' '}
                reseñas
              </Text>
            </View>
          )}

          {isUnlocked && (
            <View style={styles.moduleTabs}>
              {ROUTE_TABS.map((rt) => {
                const active = activeTab === rt.key;
                return (
                  <Pressable
                    key={rt.key}
                    style={[
                      styles.moduleTabBtn,
                      active && styles.moduleTabBtnActive,
                    ]}
                    onPress={() => {
                      setActiveTab(rt.key);
                      setMode('list');
                      setConfirmDeleteId(null);
                      setSearchQuery('');
                    }}
                  >
                    <Ionicons
                      name={rt.icon}
                      size={14}
                      color={active ? '#111827' : '#D1FAE5'}
                    />
                    <Text
                      style={[
                        styles.moduleTabText,
                        active && styles.moduleTabTextActive,
                      ]}
                    >
                      {rt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>

        {authState === 'checking' && (
          <View style={styles.checkingBox}>
            <ActivityIndicator size="large" color="#0F5C41" />
            <Text style={[styles.checkingText, { color: C.textSecondary }]}>
              Verificando sesión administrativa...
            </Text>
          </View>
        )}

        {(authState === 'unauthenticated' || authState === 'forbidden') && (
          <AdminPinLock
            email={emailInput}
            password={passwordInput}
            showPassword={showPassword}
            rememberMe={rememberMe}
            errorMessage={authError}
            loading={authSubmitting}
            isForbidden={authState === 'forbidden'}
            colors={C}
            onChangeEmail={(val) => {
              setAuthError('');
              setEmailInput(val);
            }}
            onChangePassword={(val) => {
              setAuthError('');
              setPasswordInput(val);
            }}
            onToggleShowPassword={() => setShowPassword((prev) => !prev)}
            onToggleRememberMe={() => setRememberMe((prev) => !prev)}
            onSubmit={() => {
              void handleLoginAdmin();
            }}
          />
        )}

        {isUnlocked && mode === 'list' && (
          <AdminEntityList
            activeTab={activeTab}
            perfilSubTab={perfilSubTab}
            searchQuery={searchQuery}
            filteredList={filteredList}
            confirmDeleteId={confirmDeleteId}
            listError={listError}
            showAddButton={showAddButton}
            colors={C}
            onSelectPerfilSubTab={(key) => {
              setPerfilSubTab(key);
              setConfirmDeleteId(null);
            }}
            onChangeSearch={setSearchQuery}
            onOpenCreate={handleOpenCreate}
            onOpenView={(item) => {
              setViewingItem(item);
              setMode('view');
            }}
            onOpenEdit={handleOpenEdit}
            onRequestDelete={setConfirmDeleteId}
            onCancelDelete={() => setConfirmDeleteId(null)}
            onConfirmDelete={(id) => {
              void handleConfirmDelete(id);
            }}
          />
        )}

        {isUnlocked && mode === 'view' && viewingItem && (
          <AdminEntityDetail
            viewingItem={viewingItem}
            activeTab={activeTab}
            perfilSubTab={perfilSubTab}
            listError={listError}
            colors={C}
            onBack={() => setMode('list')}
            onEdit={handleOpenEdit}
          />
        )}

        {isUnlocked && mode === 'form' && (
          <View style={styles.body}>
            <View
              style={[
                styles.subHeader,
                { backgroundColor: C.card, borderBottomColor: C.border },
              ]}
            >
              <Pressable
                style={styles.backRowBtn}
                onPress={() => setMode('list')}
              >
                <Ionicons name="arrow-back" size={18} color={C.text} />
                <Text style={[styles.subHeaderTitle, { color: C.text }]}>
                  {editingId ? 'Editar Registro' : 'Nuevo Registro'}
                </Text>
              </Pressable>
            </View>

            <ScrollView
              style={styles.listScroll}
              contentContainerStyle={styles.formScrollContent}
              keyboardShouldPersistTaps="handled"
            >
              {activeTab === 'places' && (
                <PlaceForm
                  form={placeForm}
                  setForm={setPlaceForm}
                  colors={C}
                  renderImagePicker={() =>
                    renderImagePickerFor(placeForm, setPlaceForm)
                  }
                />
              )}

              {activeTab === 'directory' && (
                <DirectoryForm
                  form={dirForm}
                  setForm={setDirForm}
                  colors={C}
                  renderImagePicker={() =>
                    renderImagePickerFor(dirForm, setDirForm)
                  }
                />
              )}

              {activeTab === 'perfil' && perfilSubTab === 'emergencias' && (
                <EmergencyForm
                  form={sosForm}
                  setForm={setSosForm}
                  colors={C}
                />
              )}

              {activeTab === 'perfil' && perfilSubTab === 'transporte' && (
                <TransportForm
                  form={busForm}
                  setForm={setBusForm}
                  colors={C}
                />
              )}

              {!!formError && (
                <Text style={styles.formErrorText}>{formError}</Text>
              )}

              <View style={styles.formFooterBtns}>
                <Pressable
                  style={[styles.cancelFormBtn, { borderColor: C.border }]}
                  onPress={() => setMode('list')}
                >
                  <Text
                    style={[styles.cancelFormText, { color: C.textSecondary }]}
                  >
                    Cancelar
                  </Text>
                </Pressable>

                <Pressable
                  style={[styles.saveFormBtn, saving && { opacity: 0.7 }]}
                  disabled={saving}
                  onPress={() => {
                    void handleSaveForm();
                  }}
                >
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={17}
                    color="#FFFFFF"
                  />
                  <Text style={styles.saveFormText}>
                    {saving
                      ? 'Guardando...'
                      : editingId
                      ? 'Guardar Cambios'
                      : 'Crear Registro'}
                  </Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        )}
        </KeyboardAvoidingView>
        <SafeAreaView edges={['bottom']} style={{ backgroundColor: C.background }} />
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  modalSafeTop: { backgroundColor: '#0F5C41' },
  header: {
    backgroundColor: '#0F5C41',
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  adminBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5A623',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
    gap: 4,
    marginBottom: 4,
  },
  adminBadgeText: {
    color: '#111827',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  closeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 4,
  },
  closeBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  headerSecondRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
    gap: 8,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DC2626',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 4,
  },
  logoutBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  statsStrip: {
    marginTop: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.18)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statsText: {
    color: '#D1FAE5',
    fontSize: 11.5,
    fontWeight: '700',
  },
  checkingBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    padding: 24,
  },
  checkingText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  moduleTabs: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 0, 0, 0.22)',
    borderRadius: 12,
    padding: 4,
    marginTop: 14,
    gap: 4,
  },
  moduleTabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 9,
    gap: 4,
  },
  moduleTabBtnActive: { backgroundColor: '#F5A623' },
  moduleTabText: { color: '#D1FAE5', fontSize: 12, fontWeight: '800' },
  moduleTabTextActive: { color: '#111827' },
  body: { flex: 1 },
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
  },
  backRowBtn: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  subHeaderTitle: { fontSize: 16, fontWeight: '800' },
  listScroll: { flex: 1 },
  formScrollContent: { padding: 16, paddingBottom: 34 },
  formErrorText: {
    color: '#E11D48',
    fontSize: 12.5,
    fontWeight: '700',
    marginTop: 10,
  },
  formFooterBtns: { flexDirection: 'row', gap: 10, marginTop: 18 },
  cancelFormBtn: {
    flex: 1,
    height: 44,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelFormText: { fontSize: 13.5, fontWeight: '700' },
  saveFormBtn: {
    flex: 1.4,
    height: 44,
    borderRadius: 11,
    backgroundColor: '#0F5C41',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  saveFormText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
});
