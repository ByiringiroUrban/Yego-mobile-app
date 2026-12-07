import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Driver, PaymentMethodId, PaymentRecord, Place, Ride, RideOffer, VehicleCategoryId } from '@/types';
import { SIM } from '@/constants/config';
import {
  MOCK_DRIVER_SELF,
  MOCK_REQUEST_PASSENGERS,
  MOCK_REQUEST_TRIPS,
  driverById,
  requestTripPlace,
} from '@/services/mock/people';
import { MOCK_RIDE_HISTORY } from '@/services/mock/history';
import {
  advanceRide,
  assignDriver,
  buildOffer,
  cancelRide,
  completeRide,
  createRide,
  startRide,
} from '@/services/mock/rideEngine';
import { useDriverStore } from '@/store/driver/driverStore';
import { useAuthStore } from '@/store/auth/authStore';
import { usePassengerStore } from '@/store/passenger/passengerStore';
import { ridePaymentReference } from '@/utils/id';
import { distanceKm } from '@/utils/geo';

interface RideState {
  currentRide: Ride | null;
  history: Ride[];
  payments: PaymentRecord[];
  offer: RideOffer | null;
  /** Timestamp after which the mock backend assigns a driver automatically. */
  autoAssignAt: number | null;
  /** True when the current request came from the driver demo control. */
  isDemoRequest: boolean;

  requestRide: (input: { categoryId: VehicleCategoryId; paymentMethodId: PaymentMethodId }) => Ride | null;
  /** Driver-side demo control: fabricates an incoming request to test the flow. */
  startSimulatedRequest: () => Ride | null;
  /** Validates a trip code without starting the trip. */
  checkTripCode: (code: string) => { ok: boolean; error?: string };
  cancelCurrentRide: (reason?: Ride['cancellationReason']) => void;
  seedMockDriver: () => void;
  acceptOffer: () => void;
  declineOffer: () => void;
  driverArrived: () => void;
  verifyTripCode: (code: string) => { ok: boolean; error?: string };
  startTrip: () => void;
  endTrip: () => void;
  payRide: (methodId: PaymentMethodId) => PaymentRecord | null;
  rateRide: (stars: number, review?: string) => void;
  clearRide: () => void;
  tick: () => void;
  resetAll: () => void;
}

const selfAsDriver = (): Driver => {
  const driver = useAuthStore.getState().driver;
  const position = useDriverStore.getState().position;
  return {
    ...MOCK_DRIVER_SELF,
    id: driver.id,
    fullName: driver.fullName,
    firstName: driver.firstName,
    lastName: driver.fullName.split(' ').slice(1).join(' '),
    initials: driver.initials,
    avatarColor: driver.avatarColor,
    phone: driver.phone,
    rating: driver.rating,
    totalTrips: driver.totalTrips,
    vehicle: driver.vehicle,
    verified: driver.verificationStatus === 'verified',
    position,
  };
};

const upsertHistory = (history: Ride[], ride: Ride): Ride[] => {
  const exists = history.some((entry) => entry.id === ride.id);
  return exists ? history.map((entry) => (entry.id === ride.id ? ride : entry)) : [ride, ...history];
};

export const useRideStore = create<RideState>()(
  persist(
    (set, get) => ({
      currentRide: null,
      history: MOCK_RIDE_HISTORY,
      payments: [],
      offer: null,
      autoAssignAt: null,
      isDemoRequest: false,

      requestRide: ({ categoryId, paymentMethodId }) => {
        const { draft } = usePassengerStore.getState();
        if (!draft.destination) return null;

        const ride = createRide({
          pickup: draft.pickup,
          destination: draft.destination,
          categoryId,
          paymentMethodId,
        });

        const driverState = useDriverStore.getState();
        const selfDriver = selfAsDriver();
        const distanceToPickup = distanceKm(selfDriver.position, ride.pickup);
        const canOffer =
          driverState.isOnline &&
          distanceToPickup <= driverState.availability.maxPickupKm;

        if (canOffer) {
          set({
            currentRide: ride,
            offer: buildOffer(ride, selfDriver),
            autoAssignAt: Date.now() + (SIM.offerWindowSec + 2) * 1000,
            isDemoRequest: false,
          });
        } else {
          set({
            currentRide: ride,
            offer: null,
            autoAssignAt: Date.now() + SIM.autoAssignDelayMs,
            isDemoRequest: false,
          });
        }

        return ride;
      },

      startSimulatedRequest: () => {
        const active = get().currentRide;
        if (active && !['completed', 'cancelled'].includes(active.status)) return null;

        const driver = useDriverStore.getState();
        const selfDriver = selfAsDriver();
        const passenger = MOCK_REQUEST_PASSENGERS[Math.floor(Math.random() * MOCK_REQUEST_PASSENGERS.length)];
        const trip = MOCK_REQUEST_TRIPS[Math.floor(Math.random() * MOCK_REQUEST_TRIPS.length)];
        const categoryId =
          driver.availability.categories[Math.floor(Math.random() * driver.availability.categories.length)] ??
          selfDriver.vehicle.categoryId;

        const ride = createRide({
          pickup: requestTripPlace(trip.pickupId),
          destination: requestTripPlace(trip.destinationId),
          categoryId,
          paymentMethodId: 'cash',
          passengerName: passenger.name,
          passengerInitials: passenger.initials,
          passengerRating: passenger.rating,
        });

        set({
          currentRide: ride,
          offer: buildOffer(ride, selfDriver),
          autoAssignAt: null,
          isDemoRequest: true,
        });
        return ride;
      },

      checkTripCode: (code) => {
        const ride = get().currentRide;
        if (!ride) return { ok: false, error: 'No active ride.' };
        const clean = code.replace(/\D/g, '');
        if (clean.length !== 4) return { ok: false, error: 'Enter the 4-digit trip code.' };
        if (clean !== ride.tripCode) return { ok: false, error: 'That code does not match this trip.' };
        return { ok: true };
      },

      seedMockDriver: () => {
        const ride = get().currentRide;
        if (!ride || ride.status !== 'searching') return;
        const candidates = useDriverStore.getState().availability.categories;
        const pool = ['drv_101', 'drv_102', 'drv_103', 'drv_104', 'drv_105', 'drv_106', 'drv_107', 'drv_108']
          .map((id) => driverById(id))
          .filter((driver) => candidates.includes(driver.vehicle.categoryId));
        const preferred = pool.filter((driver) => driver.vehicle.categoryId === ride.categoryId);
        const list = preferred.length > 0 ? preferred : pool;
        const chosen = list[Math.floor(Math.random() * list.length)];
        set({
          currentRide: assignDriver(ride, chosen),
          offer: null,
          autoAssignAt: null,
        });
      },

      acceptOffer: () => {
        const { currentRide, offer } = get();
        if (!currentRide || !offer) return;
        const driver = selfAsDriver();
        set({
          currentRide: assignDriver(currentRide, driver),
          offer: null,
          autoAssignAt: null,
        });
      },

      declineOffer: () => {
        const { currentRide, isDemoRequest } = get();
        if (!currentRide) {
          set({ offer: null });
          return;
        }
        if (isDemoRequest) {
          // Nobody is waiting on this fabricated request, so drop it entirely.
          set({ currentRide: null, offer: null, autoAssignAt: null, isDemoRequest: false });
          return;
        }
        set({
          offer: null,
          autoAssignAt: Date.now() + 1500,
        });
      },

      cancelCurrentRide: (reason = 'changed_plans') => {
        const { currentRide } = get();
        if (!currentRide) return;
        const cancelled = cancelRide(currentRide, reason);
        set({
          currentRide: cancelled,
          history: upsertHistory(get().history, cancelled),
          offer: null,
          autoAssignAt: null,
        });
      },

      driverArrived: () => {
        const ride = get().currentRide;
        if (!ride || ride.status !== 'arriving') return;
        set({
          currentRide: {
            ...ride,
            status: 'arrived',
            arrivedAt: new Date().toISOString(),
            progress: 1,
            driverPosition: ride.pickup,
            etaMin: 0,
          },
        });
      },

      verifyTripCode: (code) => {
        const ride = get().currentRide;
        if (!ride) return { ok: false, error: 'No active ride.' };
        const clean = code.replace(/\D/g, '');
        if (clean.length !== 4) return { ok: false, error: 'Enter the 4-digit trip code.' };
        if (clean !== ride.tripCode) return { ok: false, error: 'That code does not match this trip.' };
        set({ currentRide: startRide(ride) });
        return { ok: true };
      },

      startTrip: () => {
        const ride = get().currentRide;
        if (!ride) return;
        set({ currentRide: startRide(ride) });
      },

      endTrip: () => {
        const ride = get().currentRide;
        if (!ride || ride.status !== 'in_progress') return;
        const completed = completeRide(ride);
        set({ currentRide: completed, history: upsertHistory(get().history, completed) });
        useDriverStore.getState().recordCompletedTrip(completed);
      },

      payRide: (methodId) => {
        const ride = get().currentRide;
        if (!ride) return null;
        const record: PaymentRecord = {
          id: ridePaymentReference(),
          rideId: ride.id,
          methodId,
          amount: ride.fare.total,
          status: 'paid',
          createdAt: new Date().toISOString(),
          reference: ridePaymentReference(),
        };
        const paidRide: Ride = { ...ride, paymentMethodId: methodId };
        set({
          currentRide: paidRide,
          payments: [record, ...get().payments],
          history: upsertHistory(get().history, paidRide),
        });
        return record;
      },

      rateRide: (stars, review) => {
        const { currentRide, history } = get();
        if (!currentRide) return;
        const rated: Ride = {
          ...currentRide,
          rating: { stars, review: review?.trim() || undefined, createdAt: new Date().toISOString() },
        };
        set({
          currentRide: rated,
          history: upsertHistory(history, rated),
        });
      },

      clearRide: () =>
        set({ currentRide: null, offer: null, autoAssignAt: null, isDemoRequest: false }),

      tick: () => {
        const { currentRide, autoAssignAt } = get();
        if (!currentRide) {
          if (get().offer) set({ offer: null });
          return;
        }

        if (currentRide.status === 'searching') {
          if (autoAssignAt !== null && Date.now() >= autoAssignAt) {
            get().seedMockDriver();
          }
          return;
        }

        if (currentRide.status === 'completed') {
          if (!get().history.some((entry) => entry.id === currentRide.id)) {
            set({ history: upsertHistory(get().history, currentRide) });
          }
          return;
        }

        if (currentRide.status === 'cancelled') return;

        if (currentRide.status === 'arrived') {
          const arrivedAt = currentRide.arrivedAt ? new Date(currentRide.arrivedAt).getTime() : Date.now();
          if (Date.now() - arrivedAt > SIM.autoStartAfterArrivalMs) {
            get().startTrip();
          }
          return;
        }

        const next = advanceRide(currentRide, Date.now());
        if (next.status === 'completed') {
          set({ currentRide: next, history: upsertHistory(get().history, next) });
          useDriverStore.getState().recordCompletedTrip(next);
          return;
        }
        set({ currentRide: next });
      },

      resetAll: () => set({ currentRide: null, offer: null, autoAssignAt: null, history: MOCK_RIDE_HISTORY, payments: [] }),
    }),
    {
      name: 'genda-ride',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        history: state.history,
        payments: state.payments,
      }),
    },
  ),
);

export const activeRide = (ride: Ride | null) =>
  ride && !['completed', 'cancelled'].includes(ride.status) ? ride : null;

export const ridePickupLabel = (place: Place) => place.name;
