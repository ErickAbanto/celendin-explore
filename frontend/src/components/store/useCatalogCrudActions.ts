import { type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import { getOrCreateDeviceId } from '../native/deviceId';
import { sendLocalNotification } from '../native/platformPermissions';
import {
  addDirectoryReview,
  addPlaceReview,
  bannersApi,
  createDirectoryItem,
  createPlace,
  deleteDirectoryItem,
  deletePlace,
  emergenciesApi,
  transportApi,
  updateDirectoryItem,
  updatePlace,
} from '../services/api';
import { normalizePlace } from '../utils/images';
import { buildSlugId } from '../utils/slug';
import {
  BUS_REQUIRED_ERROR,
  SOS_REQUIRED_ERROR,
  buildBannerPayload,
  buildBusPayload,
  buildDirectoryPayload,
  buildPlacePayload,
  buildSosPayload,
  dbError,
  enrichPlaceInputBeforeSave,
  normalizeDirectoryItem,
} from './catalogPayloads';
import type {
  ActionResult,
  BusFormState,
  CreateDirectoryItemDTO,
  CreatePlaceDTO,
  DirFormState,
  DirectoryItemDTO,
  EmergencyNumberDTO,
  HomeBannerDTO,
  HomeDestination,
  LanguageCode,
  NotificationPreferences,
  PlaceDTO,
  PlaceFormState,
  SosFormState,
  TransportAgencyDTO,
  UpdateUserProfileDTO,
} from '../types/models';

export interface CatalogCrudDeps {
  setPlaces: Dispatch<SetStateAction<PlaceDTO[]>>;
  setDirectoryItems: Dispatch<SetStateAction<DirectoryItemDTO[]>>;
  setHomeBanners: Dispatch<SetStateAction<HomeBannerDTO[]>>;
  setEmergencyNumbers: Dispatch<SetStateAction<EmergencyNumberDTO[]>>;
  setBusAgencies: Dispatch<SetStateAction<TransportAgencyDTO[]>>;
  setSavedIds: Dispatch<SetStateAction<string[]>>;
  deviceRatings: Record<string, number>;
  setDeviceRatings: Dispatch<SetStateAction<Record<string, number>>>;
  deletedPlaceIdsRef: MutableRefObject<Set<string>>;
  deletedDirIdsRef: MutableRefObject<Set<string>>;
  notificationPrefs: NotificationPreferences;
  language: LanguageCode;
  syncPlaces: (force?: boolean) => Promise<void>;
  persistProfilePatch: (patch: UpdateUserProfileDTO) => void;
}

export function useCatalogCrudActions({
  setPlaces,
  setDirectoryItems,
  setHomeBanners,
  setEmergencyNumbers,
  setBusAgencies,
  setSavedIds,
  deviceRatings,
  setDeviceRatings,
  deletedPlaceIdsRef,
  deletedDirIdsRef,
  notificationPrefs,
  language,
  syncPlaces,
  persistProfilePatch,
}: CatalogCrudDeps) {
  const addHomeBanner = async (input: {
    etiqueta?: string;
    titulo?: string;
    subtitulo?: string;
    destino?: HomeDestination;
  }): Promise<ActionResult<HomeBannerDTO>> => {
    const payload = buildBannerPayload(input);
    if (!payload.titulo) {
      return {
        ok: false,
        error: 'El título del bloque de Inicio es obligatorio.',
      };
    }
    try {
      const created = await bannersApi.create({
        ...payload,
        id: buildSlugId('home', payload.titulo),
      });
      setHomeBanners((prev) => [...prev, created]);
      return { ok: true, item: created };
    } catch (e) {
      return dbError(e);
    }
  };

  const editHomeBanner = async (
    bannerId: string,
    input: {
      etiqueta?: string;
      titulo?: string;
      subtitulo?: string;
      destino?: HomeDestination;
    }
  ): Promise<ActionResult> => {
    const payload = buildBannerPayload(input);
    if (!payload.titulo) {
      return {
        ok: false,
        error: 'El título del bloque de Inicio es obligatorio.',
      };
    }
    try {
      const updated = await bannersApi.update(bannerId, payload);
      setHomeBanners((prev) =>
        prev.map((b) => (b.id === bannerId ? { ...b, ...updated } : b))
      );
      return { ok: true };
    } catch (e) {
      return dbError(e);
    }
  };

  const removeHomeBanner = async (bannerId: string): Promise<ActionResult> => {
    try {
      await bannersApi.remove(bannerId);
      setHomeBanners((prev) => prev.filter((b) => b.id !== bannerId));
      return { ok: true };
    } catch (e) {
      return dbError(e);
    }
  };

  const addNewPlace = async (
    input: Partial<PlaceFormState>
  ): Promise<ActionResult> => {
    const { error: enrichError, enriched } = await enrichPlaceInputBeforeSave(
      input,
      true
    );
    if (enrichError || !enriched) return { ok: false, error: enrichError };

    const { error, payload } = buildPlacePayload(enriched, true);
    if (error || !payload) return { ok: false, error };

    const newPlace: CreatePlaceDTO = {
      ...payload,
      id: buildSlugId('lugar', payload.nombre),
      etiquetaDestacado: payload.categoria,
      historia: '',
      actividades: '',
    };

    try {
      const created = await createPlace(newPlace);
      const saved = normalizePlace({
        ...created,
        ...(payload.lat !== undefined && payload.lng !== undefined
          ? { lat: payload.lat, lng: payload.lng }
          : {}),
        esExperienciaHoy: Boolean(input?.esExperienciaHoy),
      });
      setPlaces((prev) => [saved, ...prev.filter((p) => p.id !== saved.id)]);

      if (notificationPrefs.general && notificationPrefs.newPlaces) {
        void sendLocalNotification(
          saved.nombre,
          language === 'en'
            ? `New tourist destination added in ${saved.direccionCorta || 'Celendín'}.`
            : `Nuevo destino turístico disponible en ${saved.direccionCorta || 'Celendín'}.`
        );
      }

      return { ok: true, place: saved };
    } catch (e) {
      return dbError(e);
    }
  };

  const editPlace = async (
    placeId: string,
    input: Partial<PlaceFormState>
  ): Promise<ActionResult> => {
    const { error: enrichError, enriched } = await enrichPlaceInputBeforeSave(
      input,
      false
    );
    if (enrichError || !enriched) return { ok: false, error: enrichError };

    const { error, payload } = buildPlacePayload(enriched, false);
    if (error || !payload) return { ok: false, error };

    try {
      const updated = await updatePlace(placeId, payload);
      setPlaces((prev) =>
        prev.map((item) =>
          item.id === placeId
            ? normalizePlace({
                ...item,
                ...payload,
                ...(updated || {}),
                esExperienciaHoy: Boolean(input?.esExperienciaHoy),
              })
            : item
        )
      );
      return { ok: true };
    } catch (e) {
      return dbError(e);
    }
  };

  const removePlace = async (placeId: string): Promise<ActionResult> => {
    try {
      await deletePlace(placeId);
    } catch (e) {
      return dbError(e);
    }
    deletedPlaceIdsRef.current.add(placeId);
    setPlaces((prev) => prev.filter((item) => item.id !== placeId));
    setSavedIds((prev) => {
      if (!prev.includes(placeId)) return prev;
      const next = prev.filter((id) => id !== placeId);
      persistProfilePatch({ savedPlaceIds: next });
      return next;
    });
    return { ok: true };
  };

  const submitPlaceReview = async (
    placeId: string,
    rating: number
  ): Promise<ActionResult> => {
    const cleanRating = Math.min(5, Math.max(1, Math.round(Number(rating) || 5)));
    const previousVote = deviceRatings[placeId];

    setDeviceRatings((prev) => ({ ...prev, [placeId]: cleanRating }));
    setPlaces((prev) =>
      prev.map((item) => {
        if (item.id !== placeId) return item;
        const count = Number(item.resenasCount ?? 0);
        const prevSum = Number(item.ratingSum ?? Number(item.rating || 0) * count);
        const nextCount = previousVote ? Math.max(1, count) : count + 1;
        const nextSum = previousVote
          ? Math.max(0, prevSum - previousVote + cleanRating)
          : prevSum + cleanRating;
        return {
          ...item,
          resenasCount: nextCount,
          ratingSum: nextSum,
          rating: nextCount > 0 ? (nextSum / nextCount).toFixed(1) : '0.0',
        };
      })
    );

    try {
      const deviceId = await getOrCreateDeviceId();
      const updated = await addPlaceReview(placeId, {
        rating: cleanRating,
        deviceId,
      });
      setPlaces((prev) =>
        prev.map((item) =>
          item.id === placeId
            ? {
                ...item,
                rating: updated.rating,
                ratingSum: updated.ratingSum,
                resenasCount: updated.resenasCount,
                ratingsByDevice: updated.ratingsByDevice,
              }
            : item
        )
      );
      return { ok: true };
    } catch {
      return { ok: true };
    }
  };

  const addNewDirectoryItem = async (
    input: Partial<DirFormState>
  ): Promise<ActionResult<DirectoryItemDTO>> => {
    const { error, payload } = buildDirectoryPayload(input, true);
    if (error || !payload) return { ok: false, error };

    const newItem: CreateDirectoryItemDTO = {
      ...payload,
      id: buildSlugId('dir', payload.nombre),
    };

    try {
      const created = await createDirectoryItem(newItem);
      const saved = normalizeDirectoryItem(created);
      setDirectoryItems((prev) => [
        saved,
        ...prev.filter((d) => d.id !== saved.id),
      ]);
      void syncPlaces();
      return { ok: true, item: saved };
    } catch (e) {
      return dbError(e);
    }
  };

  const editDirectoryItem = async (
    itemId: string,
    input: Partial<DirFormState>
  ): Promise<ActionResult> => {
    const { error, payload } = buildDirectoryPayload(input, false);
    if (error || !payload) return { ok: false, error };

    try {
      const updated = await updateDirectoryItem(itemId, payload);
      setDirectoryItems((prev) =>
        prev.map((d) =>
          d.id === itemId
            ? normalizeDirectoryItem({ ...d, ...payload, ...(updated || {}) })
            : d
        )
      );
      void syncPlaces();
      return { ok: true };
    } catch (e) {
      return dbError(e);
    }
  };

  const removeDirectoryItem = async (itemId: string): Promise<ActionResult> => {
    try {
      await deleteDirectoryItem(itemId);
    } catch (e) {
      return dbError(e);
    }
    deletedDirIdsRef.current.add(itemId);
    setDirectoryItems((prev) => prev.filter((d) => d.id !== itemId));
    return { ok: true };
  };

  const rateDirectoryItem = async (
    itemId: string,
    stars: number
  ): Promise<void> => {
    setDirectoryItems((prev) =>
      prev.map((d) => {
        if (d.id !== itemId) return d;
        const count = Number(d.resenasCount ?? 0);
        const prevSum = Number(d.ratingSum ?? Number(d.rating || 0) * count);
        const nextCount = count + 1;
        const nextSum = prevSum + stars;
        return {
          ...d,
          resenasCount: nextCount,
          ratingSum: nextSum,
          rating: (nextSum / nextCount).toFixed(1),
        };
      })
    );
    addDirectoryReview(itemId, { rating: stars }).catch(() => {});
  };

  const addEmergencyNumber = async (
    input: Partial<SosFormState>
  ): Promise<ActionResult<EmergencyNumberDTO>> => {
    const payload = buildSosPayload(input);
    if (!payload.titulo || !payload.numero) return SOS_REQUIRED_ERROR;
    try {
      const created = await emergenciesApi.create({
        ...payload,
        id: buildSlugId('sos', payload.titulo),
      });
      setEmergencyNumbers((prev) => [...prev, created]);
      return { ok: true, item: created };
    } catch (e) {
      return dbError(e);
    }
  };

  const editEmergencyNumber = async (
    id: string,
    input: Partial<SosFormState>
  ): Promise<ActionResult> => {
    const payload = buildSosPayload(input);
    if (!payload.titulo || !payload.numero) return SOS_REQUIRED_ERROR;
    try {
      const updated = await emergenciesApi.update(id, payload);
      setEmergencyNumbers((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...updated } : item))
      );
      return { ok: true };
    } catch (e) {
      return dbError(e);
    }
  };

  const removeEmergencyNumber = async (id: string): Promise<ActionResult> => {
    try {
      await emergenciesApi.remove(id);
      setEmergencyNumbers((prev) => prev.filter((item) => item.id !== id));
      return { ok: true };
    } catch (e) {
      return dbError(e);
    }
  };

  const addBusAgency = async (
    input: Partial<BusFormState>
  ): Promise<ActionResult<TransportAgencyDTO>> => {
    const payload = buildBusPayload(input);
    if (!payload.empresa || !payload.ruta || !payload.terminal) {
      return BUS_REQUIRED_ERROR;
    }
    try {
      const created = await transportApi.create({
        ...payload,
        id: buildSlugId('bus', payload.empresa),
      });
      setBusAgencies((prev) => [...prev, created]);
      return { ok: true, item: created };
    } catch (e) {
      return dbError(e);
    }
  };

  const editBusAgency = async (
    id: string,
    input: Partial<BusFormState>
  ): Promise<ActionResult> => {
    const payload = buildBusPayload(input);
    if (!payload.empresa || !payload.ruta || !payload.terminal) {
      return BUS_REQUIRED_ERROR;
    }
    try {
      const updated = await transportApi.update(id, payload);
      setBusAgencies((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...updated } : item))
      );
      return { ok: true };
    } catch (e) {
      return dbError(e);
    }
  };

  const removeBusAgency = async (id: string): Promise<ActionResult> => {
    try {
      await transportApi.remove(id);
      setBusAgencies((prev) => prev.filter((item) => item.id !== id));
      return { ok: true };
    } catch (e) {
      return dbError(e);
    }
  };

  return {
    addHomeBanner,
    editHomeBanner,
    removeHomeBanner,
    addNewPlace,
    editPlace,
    removePlace,
    submitPlaceReview,
    addNewDirectoryItem,
    editDirectoryItem,
    removeDirectoryItem,
    rateDirectoryItem,
    addEmergencyNumber,
    editEmergencyNumber,
    removeEmergencyNumber,
    addBusAgency,
    editBusAgency,
    removeBusAgency,
  };
}
