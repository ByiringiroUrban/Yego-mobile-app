import type { VehicleCategoryId } from '@/types';
import { api } from './client';
import type { ApiDriverState, ApiEarnings, ApiOffer, ApiRide, ApiUser } from './types';

export const driverApi = {
  state: () => api<ApiDriverState>('/v1/driver/state'),

  setOnline: (online: boolean, position: { latitude: number; longitude: number }) =>
    api<ApiDriverState>('/v1/driver/online', {
      method: 'POST',
      body: { online, latitude: position.latitude, longitude: position.longitude },
    }),

  setAvailability: (patch: {
    autoAccept?: boolean;
    categories?: VehicleCategoryId[];
    maxPickupKm?: number;
  }) => api<ApiDriverState['availability']>('/v1/driver/availability', { method: 'PATCH', body: patch }),

  offers: () => api<ApiOffer[]>('/v1/driver/offers'),

  accept: (rideId: string) => api<ApiRide>(`/v1/driver/rides/${rideId}/accept`, { method: 'POST' }),

  decline: (rideId: string) => api<{ ok: boolean }>(`/v1/driver/rides/${rideId}/decline`, { method: 'POST' }),

  arrived: (rideId: string) => api<ApiRide>(`/v1/driver/rides/${rideId}/arrived`, { method: 'POST' }),

  verify: (rideId: string, code: string) =>
    api<{ ok: boolean; ride: ApiRide }>(`/v1/driver/rides/${rideId}/verify`, {
      method: 'POST',
      body: { code },
    }),

  complete: (rideId: string) => api<ApiRide>(`/v1/driver/rides/${rideId}/complete`, { method: 'POST' }),

  activeRide: () => api<ApiRide | null>('/v1/driver/rides/active'),

  trips: () => api<ApiRide[]>('/v1/driver/trips'),

  earnings: (period: 'today' | 'week' | 'month') =>
    api<ApiEarnings>(`/v1/driver/earnings?period=${period}`),

  updateProfile: (patch: {
    fullName?: string;
    email?: string | null;
    nationalId?: string;
    licenceNumber?: string;
    district?: string;
    vehicleMake?: string;
    vehicleModel?: string;
    vehiclePlate?: string;
    vehicleColor?: string;
    vehicleYear?: number;
    categoryId?: VehicleCategoryId;
  }) => api<ApiUser>('/v1/driver/profile', { method: 'PATCH', body: patch }),
};
