import type { CancellationReason, PaymentMethodId, Place, VehicleCategoryId } from '@/types';
import { api } from './client';
import type { ApiPayment, ApiRide } from './types';

interface PlaceInput {
  id: string;
  name: string;
  address: string;
  area: string;
  latitude: number;
  longitude: number;
  kind: string;
}

const placeInput = (place: Place): PlaceInput => ({
  id: place.id,
  name: place.name,
  address: place.address,
  area: place.area,
  latitude: place.latitude,
  longitude: place.longitude,
  kind: place.kind,
});

export const ridesApi = {
  create: (input: {
    categoryId: VehicleCategoryId;
    paymentMethodId: PaymentMethodId;
    pickup: Place;
    destination: Place;
  }) =>
    api<ApiRide>('/v1/rides', {
      method: 'POST',
      body: {
        categoryId: input.categoryId,
        paymentMethodId: input.paymentMethodId,
        pickup: placeInput(input.pickup),
        destination: placeInput(input.destination),
      },
    }),

  active: () => api<ApiRide | null>('/v1/rides/active'),

  byId: (rideId: string) => api<ApiRide>(`/v1/rides/${rideId}`),

  list: () => api<ApiRide[]>('/v1/rides'),

  cancel: (rideId: string, reason: CancellationReason) =>
    api<ApiRide>(`/v1/rides/${rideId}/cancel`, { method: 'POST', body: { reason } }),

  rate: (rideId: string, stars: number, review?: string) =>
    api<ApiRide>(`/v1/rides/${rideId}/rate`, {
      method: 'POST',
      body: { stars, review: review?.trim() || null },
    }),

  pay: (rideId: string, methodId: PaymentMethodId) =>
    api<ApiPayment>(`/v1/rides/${rideId}/pay`, { method: 'POST', body: { methodId } }),

  payments: () => api<ApiPayment[]>('/v1/payments'),
};
