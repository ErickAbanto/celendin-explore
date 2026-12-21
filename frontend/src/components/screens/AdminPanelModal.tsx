import React, {
  useCallback,
  useMemo,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import {
  ActivityIndicator,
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
import { Ionicons } from '@expo/vector-icons';
import { getColors } from '../styles/theme';
import { useSavedPlaces } from '../store/SavedPlacesContext';
import AdminHeader from './admin/AdminHeader';
import AdminPinLock from './admin/AdminPinLock';
import AdminEntityList from './admin/AdminEntityList';
import AdminEntityDetail from './admin/AdminEntityDetail';
import AdminImagePicker from './admin/AdminImagePicker';
import AdminStatusOverlay from './admin/AdminStatusOverlay';
import { useAdminAuth } from './admin/useAdminAuth';
import { useAdminEntityForm } from './admin/useAdminEntityForm';
import PlaceForm from './admin/forms/PlaceForm';
import DirectoryForm from './admin/forms/DirectoryForm';
import EmergencyForm from './admin/forms/EmergencyForm';
import TransportForm from './admin/forms/TransportForm';
import type {
  AdminEntityUnion,
  AdminMode,
  AdminTab,
  PerfilSubTab,
} from '../types/models';

export default function AdminPanelModal() {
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
    darkMode,
  } = useSavedPlaces();

  const C = getColors(darkMode);
  const [activeTab, setActiveTab] = useState<AdminTab>('places');
  const [perfilSubTab, setPerfilSubTab] = useState<PerfilSubTab>('emergencias');
  const [mode, setMode] = useState<AdminMode>('list');
  const [viewingItem, setViewingItem] = useState<AdminEntityUnion | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const entityForm = useAdminEntityForm({
    activeTab,
    setActiveTab,
    perfilSubTab,
    setMode,
    viewingItem,
    setViewingItem,
    setConfirmDeleteId,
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
    toggleSaved,
  });

  const handleModalReset = useCallback(() => {
    const initial: AdminTab =
      adminInitialTab === 'places' ||
      adminInitialTab === 'directory' ||
      adminInitialTab === 'perfil'
        ? adminInitialTab
        : 'places';
    setActiveTab(initial);
    setPerfilSubTab('emergencias');
    setMode('list');
    setViewingItem(null);
    setConfirmDeleteId(null);
    setSearchQuery('');
    entityForm.resetFormState();
  }, [adminInitialTab, entityForm]);

  const auth = useAdminAuth({
    adminVisible,
    setAdminVisible,
    onModalReset: handleModalReset,
  });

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

  function renderImagePickerFor<T extends { imagen: string }>(
    form: T,
    setForm: Dispatch<SetStateAction<T>>
  ) {
    return (
      <AdminImagePicker
        imagen={form.imagen}
        uploadedFileName={entityForm.uploadedFileName}
        showLinkInput={entityForm.showLinkInput}
        tempLinkText={entityForm.tempLinkText}
        colors={C}
        onChangeImagen={(nextImg) =>
          setForm((p) => ({ ...p, imagen: nextImg }))
        }
        onSetUploadedFileName={entityForm.setUploadedFileName}
        onSetShowLinkInput={entityForm.setShowLinkInput}
        onSetTempLinkText={entityForm.setTempLinkText}
        onError={entityForm.setFormError}
      />
    );
  }

  const showAddButton = !(activeTab === 'perfil' && perfilSubTab === 'favoritos');

  return (
    <Modal
      visible={adminVisible}
      animationType="slide"
      onRequestClose={auth.handleClosePanel}
    >
      <SafeAreaProvider>
        <SafeAreaView edges={['top']} style={styles.modalSafeTop} />
        <KeyboardAvoidingView
          style={[styles.container, { backgroundColor: C.background }]}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <AdminHeader
            isUnlocked={auth.isUnlocked}
            adminUser={auth.adminUser}
            adminStats={auth.adminStats}
            activeTab={activeTab}
            onSelectTab={(tab) => {
              setActiveTab(tab);
              setMode('list');
              setConfirmDeleteId(null);
              setSearchQuery('');
            }}
            onLogout={() => {
              void auth.handleLogoutAdmin();
            }}
            onClose={auth.handleClosePanel}
          />

          {auth.authState === 'checking' && (
            <View style={styles.checkingBox}>
              <ActivityIndicator size="large" color="#0F5C41" />
              <Text style={[styles.checkingText, { color: C.textSecondary }]}>
                Verificando sesión administrativa...
              </Text>
            </View>
          )}

          {(auth.authState === 'unauthenticated' ||
            auth.authState === 'forbidden') && (
            <AdminPinLock
              email={auth.emailInput}
              password={auth.passwordInput}
              showPassword={auth.showPassword}
              rememberMe={auth.rememberMe}
              errorMessage={auth.authError}
              loading={auth.authSubmitting}
              isForbidden={auth.authState === 'forbidden'}
              colors={C}
              onChangeEmail={(val) => {
                auth.setAuthError('');
                auth.setEmailInput(val);
              }}
              onChangePassword={(val) => {
                auth.setAuthError('');
                auth.setPasswordInput(val);
              }}
              onToggleShowPassword={() =>
                auth.setShowPassword((prev) => !prev)
              }
              onToggleRememberMe={() => auth.setRememberMe((prev) => !prev)}
              onSubmit={() => {
                void auth.handleLoginAdmin();
              }}
            />
          )}

          {auth.isUnlocked && mode === 'list' && (
            <AdminEntityList
              activeTab={activeTab}
              perfilSubTab={perfilSubTab}
              searchQuery={searchQuery}
              filteredList={filteredList}
              confirmDeleteId={confirmDeleteId}
              listError={entityForm.listError}
              showAddButton={showAddButton}
              colors={C}
              onSelectPerfilSubTab={(key) => {
                setPerfilSubTab(key);
                setConfirmDeleteId(null);
              }}
              onChangeSearch={setSearchQuery}
              onOpenCreate={entityForm.handleOpenCreate}
              onOpenView={(item) => {
                setViewingItem(item);
                setMode('view');
              }}
              onOpenEdit={entityForm.handleOpenEdit}
              onRequestDelete={setConfirmDeleteId}
              onCancelDelete={() => setConfirmDeleteId(null)}
              onConfirmDelete={(id) => {
                void entityForm.handleConfirmDelete(id);
              }}
            />
          )}

          {auth.isUnlocked && mode === 'view' && viewingItem && (
            <AdminEntityDetail
              viewingItem={viewingItem}
              activeTab={activeTab}
              perfilSubTab={perfilSubTab}
              listError={entityForm.listError}
              colors={C}
              onBack={() => setMode('list')}
              onEdit={entityForm.handleOpenEdit}
            />
          )}

          {auth.isUnlocked && mode === 'form' && (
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
                    {entityForm.editingId ? 'Editar Registro' : 'Nuevo Registro'}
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
                    form={entityForm.placeForm}
                    setForm={entityForm.setPlaceForm}
                    colors={C}
                    renderImagePicker={() =>
                      renderImagePickerFor(
                        entityForm.placeForm,
                        entityForm.setPlaceForm
                      )
                    }
                  />
                )}

                {activeTab === 'directory' && (
                  <DirectoryForm
                    form={entityForm.dirForm}
                    setForm={entityForm.setDirForm}
                    colors={C}
                    renderImagePicker={() =>
                      renderImagePickerFor(
                        entityForm.dirForm,
                        entityForm.setDirForm
                      )
                    }
                  />
                )}

                {activeTab === 'perfil' && perfilSubTab === 'emergencias' && (
                  <EmergencyForm
                    form={entityForm.sosForm}
                    setForm={entityForm.setSosForm}
                    colors={C}
                  />
                )}

                {activeTab === 'perfil' && perfilSubTab === 'transporte' && (
                  <TransportForm
                    form={entityForm.busForm}
                    setForm={entityForm.setBusForm}
                    colors={C}
                  />
                )}

                {!!entityForm.formError && (
                  <Text style={styles.formErrorText}>
                    {entityForm.formError}
                  </Text>
                )}

                <View style={styles.formFooterBtns}>
                  <Pressable
                    style={[styles.cancelFormBtn, { borderColor: C.border }]}
                    onPress={() => setMode('list')}
                  >
                    <Text
                      style={[
                        styles.cancelFormText,
                        { color: C.textSecondary },
                      ]}
                    >
                      Cancelar
                    </Text>
                  </Pressable>

                  <Pressable
                    style={[
                      styles.saveFormBtn,
                      entityForm.saving && { opacity: 0.7 },
                    ]}
                    disabled={entityForm.saving}
                    onPress={() => {
                      void entityForm.handleSaveForm();
                    }}
                  >
                    <Ionicons
                      name="checkmark-circle-outline"
                      size={17}
                      color="#FFFFFF"
                    />
                    <Text style={styles.saveFormText}>
                      {entityForm.saving
                        ? 'Guardando...'
                        : entityForm.editingId
                        ? 'Guardar Cambios'
                        : 'Crear Registro'}
                    </Text>
                  </Pressable>
                </View>
              </ScrollView>
            </View>
          )}
        </KeyboardAvoidingView>
        <AdminStatusOverlay
          notice={auth.statusNotice}
          colors={C}
          onDismiss={() => auth.setStatusNotice(null)}
        />
        <SafeAreaView
          edges={['bottom']}
          style={{ backgroundColor: C.background }}
        />
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  modalSafeTop: { backgroundColor: '#0F5C41' },
  checkingBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    padding: 24,
  },
  checkingText: { fontSize: 13.5, fontWeight: '700' },
  body: { flex: 1 },
  subHeader: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderBottomWidth: 1,
  },
  backRowBtn: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  subHeaderTitle: { fontSize: 15.5, fontWeight: '800' },
  listScroll: { flex: 1 },
  formScrollContent: { padding: 16, paddingBottom: 32 },
  formErrorText: {
    color: '#DC2626',
    fontSize: 12.5,
    fontWeight: '700',
    marginTop: 12,
  },
  formFooterBtns: { flexDirection: 'row', gap: 10, marginTop: 20 },
  cancelFormBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelFormText: { fontSize: 13.5, fontWeight: '700' },
  saveFormBtn: {
    flex: 1.4,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#0F5C41',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  saveFormText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
});
