import type { Place } from '@/types';
import { api } from './client';
import type { ApiPlace, ApiSavedPlace } from './types';

function placeBody(place: Place) {
  return {
    id: place.id,
    name: place.name,
    address: place.address,
    area: place.area,
    latitude: place.latitude,
    longitude: place.longitude,
    kind: place.kind,
  };
}

export const placesApi = {
  search: (query: string, limit = 6) =>
    api<ApiPlace[]>(`/v1/places?q=${encodeURIComponent(query.trim())}&limit=${limit}`),
};

export const savedPlacesApi = {
  list: () => api<ApiSavedPlace[]>('/v1/saved-places'),

  add: (label: string, place: Place) =>
    api<ApiSavedPlace>('/v1/saved-places', {
      method: 'POST',
      body: { label, place: placeBody(place) },
    }),

  remove: (id: string) =>
    api<{ ok: boolean }>(`/v1/saved-places/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
