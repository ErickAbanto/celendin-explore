import type {
  AdminChangePasswordRequestDTO,
  AdminForgotPasswordRequestDTO,
  AdminLoginRequestDTO,
  AdminLoginResponseDTO,
  AdminResetPasswordRequestDTO,
  AdminSessionStatusDTO,
  AdminStatsDTO,
  AdminVerifyResetCodeRequestDTO,
  AdminVerifyResetCodeResponseDTO,
  CreateDirectoryItemDTO,
  CreateEmergencyNumberDTO,
  CreateHomeBannerDTO,
  CreatePlaceDTO,
  CreatePlaceReviewDTO,
  CreateTransportAgencyDTO,
  DeleteResultDTO,
  DirectoryItemDTO,
  EmergencyNumberDTO,
  HomeBannerDTO,
  PlaceDTO,
  RateDirectoryItemDTO,
  TransportAgencyDTO,
  UpdateDirectoryItemDTO,
  UpdateEmergencyNumberDTO,
  UpdateHomeBannerDTO,
  UpdatePlaceDTO,
  UpdateTransportAgencyDTO,
  UpdateUserProfileDTO,
  UserProfileDTO,
} from '@shared/types';
import { API_URL, DEVICE_ID } from '../constants/config';

export class ApiError extends Error {
  public readonly status: number;
  public readonly data: unknown;

  constructor(message: string, status: number, data: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

// Token CSRF almacenado únicamente en memoria (nunca en localStorage ni sessionStorage)
let csrfTokenInMemory: string | null = null;
type AuthFailureListener = (status: number, message: string) => void;
let onAuthFailureListener: AuthFailureListener | null = null;

export function setAuthFailureListener(
  listener: AuthFailureListener | null
): void {
  onAuthFailureListener = listener;
}

export function clearInMemoryCsrfToken(): void {
  csrfTokenInMemory = null;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const controller = new AbortController();
  const timeoutMs = (options.method || 'GET').toUpperCase() === 'GET' ? 45000 : 35000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const method = (options.method || 'GET').toUpperCase();
  const isMutating =
    method === 'POST' ||
    method === 'PUT' ||
    method === 'PATCH' ||
    method === 'DELETE';

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...((options.headers as Record<string, string> | undefined) || {}),
    };
    if (isMutating && csrfTokenInMemory) {
      headers['X-CSRF-Token'] = csrfTokenInMemory;
    }

    const res = await fetch(`${API_URL}/api${path}`, {
      ...options,
      credentials: 'include',
      headers,
      signal: controller.signal,
    });

    const payload = (await res.json().catch(() => null)) as
      | (T & { error?: string })
      | null;

    if (!res.ok) {
      const errorMsg = payload?.error || `HTTP ${res.status}`;
      if (
        (res.status === 401 || res.status === 403) &&
        !path.startsWith('/auth/')
      ) {
        csrfTokenInMemory = null;
        onAuthFailureListener?.(res.status, errorMsg);
      }
      throw new ApiError(errorMsg, res.status, payload);
    }

    return payload as T;
  } finally {
    clearTimeout(timer);
  }
}

export const authApi = {
  getSession: async (): Promise<AdminSessionStatusDTO> => {
    const status = await request<AdminSessionStatusDTO>('/auth/session');
    csrfTokenInMemory =
      status.authenticated && status.csrfToken ? status.csrfToken : null;
    return status;
  },
  login: async (
    credentials: AdminLoginRequestDTO
  ): Promise<AdminLoginResponseDTO> => {
    const res = await request<AdminLoginResponseDTO>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    csrfTokenInMemory = res.csrfToken;
    return res;
  },
  logout: async (): Promise<{ ok: boolean }> => {
    try {
      return await request<{ ok: boolean }>('/auth/logout', {
        method: 'POST',
      });
    } finally {
      csrfTokenInMemory = null;
    }
  },
  changePassword: async (
    payload: AdminChangePasswordRequestDTO
  ): Promise<{ ok: boolean; message: string }> => {
    const res = await request<{ ok: boolean; message: string }>(
      '/auth/change-password',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    csrfTokenInMemory = null;
    return res;
  },
  getAdminStats: (): Promise<AdminStatsDTO> =>
    request<AdminStatsDTO>('/admin/stats'),
  forgotPassword: (
    payload: AdminForgotPasswordRequestDTO
  ): Promise<{ ok: true; message: string }> =>
    request<{ ok: true; message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  verifyResetCode: (
    payload: AdminVerifyResetCodeRequestDTO
  ): Promise<AdminVerifyResetCodeResponseDTO> =>
    request<AdminVerifyResetCodeResponseDTO>('/auth/verify-reset-code', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  resetPassword: (
    payload: AdminResetPasswordRequestDTO
  ): Promise<{ ok: true; loginEmail: string; message: string }> =>
    request<{ ok: true; loginEmail: string; message: string }>(
      '/auth/reset-password',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),
};

export const getPlaces = (): Promise<PlaceDTO[]> => request<PlaceDTO[]>('/places');
export const getDirectory = (): Promise<DirectoryItemDTO[]> =>
  request<DirectoryItemDTO[]>('/directory');

export const geocodePlaceInGoogle = (
  query: string
): Promise<{
  found: boolean;
  lat?: number;
  lng?: number;
  placeLabel?: string;
}> =>
  request('/places/geocode-google', {
    method: 'POST',
    body: JSON.stringify({ query }),
  });

export const resolvePlaceMapLink = (
  url: string
): Promise<{
  resolvedUrl: string;
  lat?: number;
  lng?: number;
  placeName?: string;
}> =>
  request('/places/resolve-map-link', {
    method: 'POST',
    body: JSON.stringify({ url }),
  });

export const createPlace = (place: CreatePlaceDTO): Promise<PlaceDTO> =>
  request<PlaceDTO>('/places', {
    method: 'POST',
    body: JSON.stringify(place),
  });

export const updatePlace = (
  placeId: string,
  place: UpdatePlaceDTO
): Promise<PlaceDTO> =>
  request<PlaceDTO>(`/places/${encodeURIComponent(placeId)}`, {
    method: 'PUT',
    body: JSON.stringify(place),
  });

export const deletePlace = (placeId: string): Promise<DeleteResultDTO> =>
  request<DeleteResultDTO>(`/places/${encodeURIComponent(placeId)}`, {
    method: 'DELETE',
  });

export const createDirectoryItem = (
  item: CreateDirectoryItemDTO
): Promise<DirectoryItemDTO> =>
  request<DirectoryItemDTO>('/directory', {
    method: 'POST',
    body: JSON.stringify(item),
  });

export const updateDirectoryItem = (
  itemId: string,
  item: UpdateDirectoryItemDTO
): Promise<DirectoryItemDTO> =>
  request<DirectoryItemDTO>(`/directory/${encodeURIComponent(itemId)}`, {
    method: 'PUT',
    body: JSON.stringify(item),
  });

export const deleteDirectoryItem = (itemId: string): Promise<DeleteResultDTO> =>
  request<DeleteResultDTO>(`/directory/${encodeURIComponent(itemId)}`, {
    method: 'DELETE',
  });

export const addPlaceReview = (
  placeId: string,
  review: CreatePlaceReviewDTO
): Promise<PlaceDTO> =>
  request<PlaceDTO>(`/places/${encodeURIComponent(placeId)}/reviews`, {
    method: 'POST',
    body: JSON.stringify(review),
  });

export const addDirectoryReview = (
  itemId: string,
  ratingPayload: RateDirectoryItemDTO
): Promise<DirectoryItemDTO> =>
  request<DirectoryItemDTO>(`/directory/${encodeURIComponent(itemId)}/reviews`, {
    method: 'POST',
    body: JSON.stringify(ratingPayload),
  });

export const getProfile = (
  deviceId: string = DEVICE_ID
): Promise<UserProfileDTO> =>
  request<UserProfileDTO>(`/profile/${encodeURIComponent(deviceId)}`);

export const saveProfile = (
  deviceId: string,
  updates: UpdateUserProfileDTO
): Promise<UserProfileDTO> =>
  request<UserProfileDTO>(`/profile/${encodeURIComponent(deviceId)}`, {
    method: 'PUT',
    body: JSON.stringify(updates),
  });

interface CrudClient<TDTO, TCreate, TUpdate> {
  list: () => Promise<TDTO[]>;
  create: (item: TCreate) => Promise<TDTO>;
  update: (id: string, item: TUpdate) => Promise<TDTO>;
  remove: (id: string) => Promise<DeleteResultDTO>;
}

function buildCrud<TDTO, TCreate, TUpdate>(
  resource: string
): CrudClient<TDTO, TCreate, TUpdate> {
  return {
    list: (): Promise<TDTO[]> => request<TDTO[]>(`/${resource}`),
    create: (item: TCreate): Promise<TDTO> =>
      request<TDTO>(`/${resource}`, {
        method: 'POST',
        body: JSON.stringify(item),
      }),
    update: (id: string, item: TUpdate): Promise<TDTO> =>
      request<TDTO>(`/${resource}/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: JSON.stringify(item),
      }),
    remove: (id: string): Promise<DeleteResultDTO> =>
      request<DeleteResultDTO>(`/${resource}/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }),
  };
}

export const bannersApi = buildCrud<
  HomeBannerDTO,
  CreateHomeBannerDTO,
  UpdateHomeBannerDTO
>('banners');

export const emergenciesApi = buildCrud<
  EmergencyNumberDTO,
  CreateEmergencyNumberDTO,
  UpdateEmergencyNumberDTO
>('emergencies');

export const transportApi = buildCrud<
  TransportAgencyDTO,
  CreateTransportAgencyDTO,
  UpdateTransportAgencyDTO
>('transport');

export interface RemoteMonetizationConfig {
  enableSponsorBanner: boolean;
  badgeEs: string;
  badgeEn: string;
  titleEs: string;
  titleEn: string;
  subtitleEs: string;
  subtitleEn: string;
  whatsappPhone: string;
}

export const monetizationApi = {
  getConfig: (): Promise<RemoteMonetizationConfig> =>
    request<RemoteMonetizationConfig>('/monetization'),
  updateConfig: (
    payload: Partial<RemoteMonetizationConfig>
  ): Promise<RemoteMonetizationConfig> =>
    request<RemoteMonetizationConfig>('/admin/monetization', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
};
