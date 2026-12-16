import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { NotificationItem, PassengerSettings, PaymentMethodId, Place, SavedPlace } from '@/types';
import { SIMULATED_DEVICE_LOCATION } from '@/services/mock/places';
import { MOCK_NOTIFICATIONS } from '@/services/mock/history';
import { errorMessage } from '@/services/api/client';
import { toSavedPlace } from '@/services/api/mappers';
import { savedPlacesApi } from '@/services/api/places';

export interface BookingDraft {
  pickup: Place;
  destination: Place | null;
}

const currentLocationPlace: Place = {
  id: 'place_current',
  name: 'Current location',
  address: SIMULATED_DEVICE_LOCATION.label,
  area: SIMULATED_DEVICE_LOCATION.area,
  latitude: SIMULATED_DEVICE_LOCATION.latitude,
  longitude: SIMULATED_DEVICE_LOCATION.longitude,
  kind: 'landmark',
};

interface PassengerState {
  savedPlaces: SavedPlace[];
  defaultPaymentMethodId: PaymentMethodId;
  recentSearches: Place[];
  notifications: NotificationItem[];
  settings: PassengerSettings;
  draft: BookingDraft;

  setDraftPickup: (place: Place) => void;
  setDraftDestination: (place: Place | null) => void;
  resetDraft: () => void;

  refreshSavedPlaces: () => Promise<void>;
  addSavedPlace: (label: string, place: Place) => Promise<{ ok: boolean; error?: string }>;
  updateSavedPlace: (id: string, label: string) => void;
  removeSavedPlace: (id: string) => Promise<{ ok: boolean; error?: string }>;

  setDefaultPaymentMethod: (id: PaymentMethodId) => void;
  addRecentSearch: (place: Place) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  updateSettings: (patch: Partial<PassengerSettings>) => void;
}

export const usePassengerStore = create<PassengerState>()(
  persist(
    (set, get) => ({
      // Loaded from the server after sign-in (see refreshSavedPlaces).
      savedPlaces: [],
      defaultPaymentMethodId: 'mtn_momo',
      recentSearches: [],
      notifications: MOCK_NOTIFICATIONS,
      settings: {
        language: 'en',
        pushRides: true,
        pushPromos: false,
        emailReceipts: true,
        shareTripWithContacts: true,
      },
      draft: { pickup: currentLocationPlace, destination: null },

      setDraftPickup: (place) => set({ draft: { ...get().draft, pickup: place } }),
      setDraftDestination: (place) => set({ draft: { ...get().draft, destination: place } }),
      resetDraft: () => set({ draft: { pickup: currentLocationPlace, destination: null } }),

      refreshSavedPlaces: async () => {
        try {
          const rows = await savedPlacesApi.list();
          set({ savedPlaces: rows.map(toSavedPlace) });
        } catch {
          /* Keep the list that is already on screen. */
        }
      },

      addSavedPlace: async (label, place) => {
        try {
          const raw = await savedPlacesApi.add(label, place);
          set({ savedPlaces: [...get().savedPlaces, toSavedPlace(raw)] });
          return { ok: true };
        } catch (error) {
          return { ok: false, error: errorMessage(error, 'Could not save this place. Try again.') };
        }
      },

      updateSavedPlace: (id, label) =>
        set({
          savedPlaces: get().savedPlaces.map((saved) => (saved.id === id ? { ...saved, label } : saved)),
        }),

      removeSavedPlace: async (id) => {
        const previous = get().savedPlaces;
        set({ savedPlaces: previous.filter((saved) => saved.id !== id) });
        try {
          await savedPlacesApi.remove(id);
          return { ok: true };
        } catch (error) {
          set({ savedPlaces: previous });
          return { ok: false, error: errorMessage(error, 'Could not remove this place. Try again.') };
        }
      },

      setDefaultPaymentMethod: (defaultPaymentMethodId) => set({ defaultPaymentMethodId }),

      addRecentSearch: (place) => {
        const withoutDuplicates = get().recentSearches.filter((item) => item.id !== place.id);
        set({ recentSearches: [place, ...withoutDuplicates].slice(0, 6) });
      },

      markNotificationRead: (id) =>
        set({
          notifications: get().notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
        }),

      markAllNotificationsRead: () =>
        set({ notifications: get().notifications.map((n) => ({ ...n, read: true })) }),

      updateSettings: (patch) => set({ settings: { ...get().settings, ...patch } }),
    }),
    {
      name: 'genda-passenger',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        savedPlaces: state.savedPlaces,
        defaultPaymentMethodId: state.defaultPaymentMethodId,
        recentSearches: state.recentSearches,
        notifications: state.notifications,
        settings: state.settings,
      }),
    },
  ),
);

export const unreadNotificationCount = (items: NotificationItem[]) => items.filter((n) => !n.read).length;
