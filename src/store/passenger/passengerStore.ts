import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { NotificationItem, PassengerSettings, PaymentMethodId, Place, SavedPlace } from '@/types';
import { HOME_PLACE, WORK_PLACE, SIMULATED_DEVICE_LOCATION } from '@/services/mock/places';
import { MOCK_NOTIFICATIONS } from '@/services/mock/history';
import { createId } from '@/utils/id';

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

  addSavedPlace: (label: string, place: Place) => void;
  updateSavedPlace: (id: string, label: string) => void;
  removeSavedPlace: (id: string) => void;

  setDefaultPaymentMethod: (id: PaymentMethodId) => void;
  addRecentSearch: (place: Place) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  updateSettings: (patch: Partial<PassengerSettings>) => void;
}

const initialSavedPlaces: SavedPlace[] = [
  { id: 'saved_home', label: 'Home', place: HOME_PLACE },
  { id: 'saved_work', label: 'Work', place: WORK_PLACE },
  { id: 'saved_gym', label: 'Gym', place: { ...HOME_PLACE, id: 'place_kacyiru', name: 'Kacyiru Sector Office', address: 'KG 7 Ave, Kacyiru', area: 'Kacyiru', latitude: -1.939, longitude: 30.082 } },
];

export const usePassengerStore = create<PassengerState>()(
  persist(
    (set, get) => ({
      savedPlaces: initialSavedPlaces,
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

      addSavedPlace: (label, place) =>
        set({
          savedPlaces: [...get().savedPlaces, { id: createId('saved'), label, place }],
        }),

      updateSavedPlace: (id, label) =>
        set({
          savedPlaces: get().savedPlaces.map((saved) => (saved.id === id ? { ...saved, label } : saved)),
        }),

      removeSavedPlace: (id) =>
        set({ savedPlaces: get().savedPlaces.filter((saved) => saved.id !== id) }),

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
