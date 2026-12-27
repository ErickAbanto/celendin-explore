import { useState, type Dispatch, type SetStateAction } from 'react';
import { Alert, Platform } from 'react-native';
import {
  EMPTY_BUS_FORM,
  EMPTY_DIR_FORM,
  EMPTY_PLACE_FORM,
  EMPTY_SOS_FORM,
  IMAGE_URL_REGEX,
} from '../../constants/adminDefaults';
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
} from '../../types/models';

export interface UseAdminEntityFormParams {
  activeTab: AdminTab;
  setActiveTab: Dispatch<SetStateAction<AdminTab>>;
  perfilSubTab: PerfilSubTab;
  setMode: Dispatch<SetStateAction<AdminMode>>;
  viewingItem: AdminEntityUnion | null;
  setViewingItem: Dispatch<SetStateAction<AdminEntityUnion | null>>;
  setConfirmDeleteId: Dispatch<SetStateAction<string | null>>;
  addNewPlace: (input: Partial<PlaceFormState>) => Promise<ActionResult>;
  editPlace: (id: string, input: Partial<PlaceFormState>) => Promise<ActionResult>;
  removePlace: (id: string) => Promise<ActionResult>;
  addNewDirectoryItem: (
    input: Partial<DirFormState>
  ) => Promise<ActionResult<DirectoryItemDTO>>;
  editDirectoryItem: (
    id: string,
    input: Partial<DirFormState>
  ) => Promise<ActionResult>;
  removeDirectoryItem: (id: string) => Promise<ActionResult>;
  addEmergencyNumber: (
    input: Partial<SosFormState>
  ) => Promise<ActionResult<EmergencyNumberDTO>>;
  editEmergencyNumber: (
    id: string,
    input: Partial<SosFormState>
  ) => Promise<ActionResult>;
  removeEmergencyNumber: (id: string) => Promise<ActionResult>;
  addBusAgency: (
    input: Partial<BusFormState>
  ) => Promise<ActionResult<TransportAgencyDTO>>;
  editBusAgency: (
    id: string,
    input: Partial<BusFormState>
  ) => Promise<ActionResult>;
  removeBusAgency: (id: string) => Promise<ActionResult>;
  toggleSaved: (id: string) => void;
}

export function useAdminEntityForm(params: UseAdminEntityFormParams) {
  const {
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
  } = params;

  const [editingId, setEditingId] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [tempLinkText, setTempLinkText] = useState('');

  const [placeForm, setPlaceForm] = useState<PlaceFormState>(EMPTY_PLACE_FORM);
  const [dirForm, setDirForm] = useState<DirFormState>(EMPTY_DIR_FORM);
  const [sosForm, setSosForm] = useState<SosFormState>(EMPTY_SOS_FORM);
  const [busForm, setBusForm] = useState<BusFormState>(EMPTY_BUS_FORM);

  const [formError, setFormError] = useState('');
  const [listError, setListError] = useState('');
  const [saving, setSaving] = useState(false);

  const resetFormState = () => {
    setEditingId(null);
    setFormError('');
    setListError('');
  };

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
    const existingImg = 'imagen' in item ? String(item.imagen || '').trim() : '';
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
        mejorHorario: p.tips?.mejorHorario || p.horario || '8:00 am – 5:00 pm',
        dificultad: p.tips?.dificultad || 'Fácil – Moderada',
        desc: p.desc || '',
        imagen: p.imagen || '',
        mapEmbedUrl: p.mapEmbedUrl || '',
        lat:
          p.lat != null && Number.isFinite(Number(p.lat)) ? String(p.lat) : '',
        lng:
          p.lng != null && Number.isFinite(Number(p.lng)) ? String(p.lng) : '',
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
        esDestacado: Boolean(d.esDestacado),
        etiquetaPromo: d.etiquetaPromo || '',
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

    setMode('list');
    setEditingId(null);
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

  return {
    editingId,
    uploadedFileName,
    setUploadedFileName,
    showLinkInput,
    setShowLinkInput,
    tempLinkText,
    setTempLinkText,
    placeForm,
    setPlaceForm,
    dirForm,
    setDirForm,
    sosForm,
    setSosForm,
    busForm,
    setBusForm,
    formError,
    setFormError,
    listError,
    saving,
    resetFormState,
    handleOpenCreate,
    handleOpenEdit,
    handleSaveForm,
    handleConfirmDelete,
  };
}
