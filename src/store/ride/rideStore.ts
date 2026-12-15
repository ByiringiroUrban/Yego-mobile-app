import { create } from 'zustand';
import type {
  Driver,
  PaymentMethodId,
  PaymentRecord,
  Place,
  Ride,
  RideOffer,
  VehicleCategoryId,
} from '@/types';
import { SIM } from '@/constants/config';
import { MOCK_DRIVER_SELF, MOCK_REQUEST_PASSENGERS, MOCK_REQUEST_TRIPS, requestTripPlace } from '@/services/mock/people';
import {
  assignDriver,
  buildOffer,
  cancelRide,
  completeRide,
  createRide,
  pickupRoute,
  startRide,
  tripRoute,
} from '@/services/mock/rideEngine';
import { driverApi } from '@/services/api/driver';
import { ApiError, errorMessage } from '@/services/api/client';
import { toOffer, toPayment, toRide } from '@/services/api/mappers';
import { ridesApi } from '@/services/api/rides';
import { useAuthStore } from '@/store/auth/authStore';
import { useDriverStore } from '@/store/driver/driverStore';
import { usePassengerStore } from '@/store/passenger/passengerStore';
import { pointAlongPath } from '@/utils/geo';

interface ActionResult {
  ok: boolean;
  error?: string;
}

const OFFER_DECLINED_MS = 10 * 60 * 1000;
/** Rides this driver rejected or let expire, so polling does not offer them again. */
const declinedOffers = new Map<string, number>();

const isOpenRide = (ride: Ride | null): boolean =>
  ride !== null && !['completed', 'cancelled'].includes(ride.status);

interface RideState {
  currentRide: Ride | null;
  history: Ride[];
  payments: PaymentRecord[];
  /** Offer the driver request screen is showing. */
  offer: RideOffer | null;
  offers: RideOffer[];
  /** True when the current request came from the driver demo control. */
  isDemoRequest: boolean;
  busy: boolean;
  error: string | null;

  requestRide: (input: { categoryId: VehicleCategoryId; paymentMethodId: PaymentMethodId }) => Promise<Ride | null>;
  cancelCurrentRide: (reason?: Ride['cancellationReason']) => Promise<void>;
  payRide: (methodId: PaymentMethodId) => Promise<PaymentRecord | null>;
  rateRide: (stars: number, review?: string) => Promise<void>;
  clearRide: () => void;
  refreshHistory: () => Promise<void>;

  /** Driver-side demo control: fabricates an incoming request to test the flow. */
  startSimulatedRequest: () => Ride | null;
  refreshOffers: () => Promise<void>;
  acceptOffer: () => Promise<ActionResult>;
  declineOffer: () => void;
  driverArrived: () => Promise<ActionResult>;
  verifyTripCode: (code: string) => Promise<ActionResult>;
  endTrip: () => Promise<void>;

  tick: () => void;
  poll: () => Promise<void>;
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

/** Local movement for the map. The server owns the status, not the position. */
function withMotion(ride: Ride, now: number): Ride {
  if (ride.status === 'arriving' && ride.acceptedAt) {
    const progress = Math.min(1, (now - new Date(ride.acceptedAt).getTime()) / (SIM.arrivingLegSeconds * 1000));
    return {
      ...ride,
      progress,
      driverPosition: pointAlongPath(pickupRoute(ride), progress),
      etaMin: Math.max(1, Math.ceil((1 - progress) * (ride.etaMin || 4))),
    };
  }

  if (ride.status === 'in_progress' && ride.startedAt) {
    const progress = Math.min(1, (now - new Date(ride.startedAt).getTime()) / (SIM.tripLegSeconds * 1000));
    return {
      ...ride,
      progress,
      driverPosition: pointAlongPath(tripRoute(ride), progress),
      remainingKm: Math.max(0, Math.round(ride.distanceKm * (1 - progress) * 10) / 10),
      etaMin: Math.max(0, Math.ceil(ride.durationMin * (1 - progress))),
    };
  }

  return ride;
}

export const useRideStore = create<RideState>()((set, get) => ({
  currentRide: null,
  history: [],
  payments: [],
  offer: null,
  offers: [],
  isDemoRequest: false,
  busy: false,
  error: null,

  requestRide: async ({ categoryId, paymentMethodId }) => {
    const { draft } = usePassengerStore.getState();
    if (!draft.destination) return null;
    if (!useAuthStore.getState().session) {
      set({ error: 'Sign in to book a ride.' });
      return null;
    }

    set({ busy: true, error: null });
    try {
      const raw = await ridesApi.create({
        categoryId,
        paymentMethodId,
        pickup: draft.pickup,
        destination: draft.destination,
      });
      const ride = toRide(raw);
      set({ currentRide: ride, offer: null, offers: [], isDemoRequest: false, busy: false });
      return ride;
    } catch (error) {
      set({ busy: false, error: errorMessage(error, 'Could not book the ride. Try again.') });
      return null;
    }
  },

  cancelCurrentRide: async (reason = 'changed_plans') => {
    const { currentRide, isDemoRequest } = get();
    if (!currentRide) return;

    if (isDemoRequest || currentRide.simulated) {
      const cancelled = cancelRide(currentRide, reason);
      set({ currentRide: cancelled, offer: null, isDemoRequest: false });
      return;
    }

    try {
      const raw = await ridesApi.cancel(currentRide.id, reason);
      const isDriver = useAuthStore.getState().session?.role === 'driver';
      set({
        // The driver goes back to the dashboard; the passenger sees the reason.
        currentRide: isDriver ? null : toRide(raw),
        offer: null,
        offers: [],
      });
      await get().refreshHistory();
    } catch (error) {
      set({ error: errorMessage(error, 'Could not cancel the ride.') });
    }
  },

  payRide: async (methodId) => {
    const ride = get().currentRide;
    if (!ride) return null;
    try {
      const raw = await ridesApi.pay(ride.id, methodId);
      const record = toPayment(raw);
      const paidRide: Ride = { ...ride, paymentMethodId: methodId };
      set({
        currentRide: paidRide,
        payments: [record, ...get().payments.filter((item) => item.id !== record.id)],
      });
      await get().refreshHistory();
      return record;
    } catch (error) {
      set({ error: errorMessage(error, 'The payment was not saved. Try again.') });
      return null;
    }
  },

  rateRide: async (stars, review) => {
    const { currentRide } = get();
    if (!currentRide) return;
    try {
      const raw = await ridesApi.rate(currentRide.id, stars, review);
      // The rating screen clears the ride right after this call; do not put it back.
      if (get().currentRide?.id === raw.id) set({ currentRide: toRide(raw) });
      await get().refreshHistory();
    } catch (error) {
      set({ error: errorMessage(error, 'Could not save your rating.') });
    }
  },

  clearRide: () => set({ currentRide: null, offer: null, offers: [], isDemoRequest: false, error: null }),

  refreshHistory: async () => {
    if (!useAuthStore.getState().session) return;
    try {
      const [rides, payments] = await Promise.all([ridesApi.list(), ridesApi.payments()]);
      set({ history: rides.map(toRide), payments: payments.map(toPayment) });
    } catch {
      /* Keep what is on screen. */
    }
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
      offers: [],
      isDemoRequest: true,
    });
    return ride;
  },

  refreshOffers: async () => {
    const session = useAuthStore.getState().session;
    if (!session || session.role !== 'driver' || get().isDemoRequest) return;
    if (isOpenRide(get().currentRide)) return;

    try {
      const now = Date.now();
      const currentOffer = get().offer;
      let list = (await driverApi.offers()).map(toOffer).filter((item) => {
        const until = declinedOffers.get(item.id);
        if (until === undefined) return true;
        if (until > now) return false;
        declinedOffers.delete(item.id);
        return true;
      });

      if (currentOffer) {
        if (currentOffer.expiresAt > now && list.some((item) => item.id === currentOffer.id)) {
          // Keep the same object while the server lists the same ride again, so
          // the countdown does not restart every time the app polls.
          list = list.map((item) => (item.id === currentOffer.id ? currentOffer : item));
        } else if (currentOffer.expiresAt <= now) {
          declinedOffers.set(currentOffer.id, now + OFFER_DECLINED_MS);
          list = list.filter((item) => item.id !== currentOffer.id);
        }
      }

      set({ offers: list, offer: list[0] ?? null });
    } catch {
      /* Keep the list as it is. */
    }
  },

  acceptOffer: async () => {
    const { offer, currentRide, isDemoRequest } = get();
    if (!offer) return { ok: false, error: 'This request is no longer open.' };

    if (isDemoRequest && currentRide) {
      set({ currentRide: assignDriver(currentRide, selfAsDriver()), offer: null, offers: [] });
      return { ok: true };
    }

    try {
      const raw = await driverApi.accept(offer.id);
      const accepted = toRide(raw);
      set({
        currentRide: { ...accepted, pickupOrigin: accepted.pickupOrigin ?? accepted.driverPosition },
        offer: null,
        offers: get().offers.filter((item) => item.id !== offer.id),
        isDemoRequest: false,
      });
      return { ok: true };
    } catch (error) {
      set({ offer: null, offers: get().offers.filter((item) => item.id !== offer.id) });
      return { ok: false, error: errorMessage(error, 'Another driver took this ride.') };
    }
  },

  declineOffer: () => {
    const { offer, isDemoRequest } = get();
    if (isDemoRequest) {
      set({ currentRide: null, offer: null, offers: [], isDemoRequest: false });
      return;
    }
    if (offer) {
      declinedOffers.set(offer.id, Date.now() + OFFER_DECLINED_MS);
      void driverApi.decline(offer.id).catch(() => undefined);
    }
    set({ offer: null, offers: get().offers.filter((item) => item.id !== offer?.id) });
  },

  driverArrived: async () => {
    const ride = get().currentRide;
    if (!ride || ride.status !== 'arriving') {
      return { ok: false, error: 'This ride is not on the way to pickup.' };
    }

    if (ride.simulated) {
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
      return { ok: true };
    }

    try {
      const arrived = toRide(await driverApi.arrived(ride.id));
      set({ currentRide: { ...arrived, pickupOrigin: arrived.pickupOrigin ?? ride.pickupOrigin } });
      return { ok: true };
    } catch (error) {
      const message = errorMessage(error, 'Could not mark the pickup. Try again.');
      set({ error: message });
      return { ok: false, error: message };
    }
  },

  verifyTripCode: async (code) => {
    const ride = get().currentRide;
    if (!ride) return { ok: false, error: 'No active ride.' };
    const clean = code.replace(/\D/g, '');
    if (clean.length !== 4) return { ok: false, error: 'Enter the 4-digit trip code.' };

    if (ride.simulated) {
      if (clean !== ride.tripCode) return { ok: false, error: 'That code does not match this trip.' };
      set({ currentRide: startRide(ride) });
      return { ok: true };
    }

    try {
      const result = await driverApi.verify(ride.id, clean);
      set({ currentRide: toRide(result.ride) });
      return { ok: true };
    } catch (error) {
      return { ok: false, error: errorMessage(error, 'That code does not match this trip.') };
    }
  },

  endTrip: async () => {
    const ride = get().currentRide;
    if (!ride || ride.status !== 'in_progress') return;

    if (ride.simulated) {
      set({ currentRide: completeRide(ride) });
      useDriverStore.getState().recordCompletedTrip(completeRide(ride));
      return;
    }

    try {
      const completed = toRide(await driverApi.complete(ride.id));
      set({ currentRide: completed });
      useDriverStore.getState().recordCompletedTrip(completed);
      await get().refreshHistory();
    } catch (error) {
      set({ error: errorMessage(error, 'Could not end the trip. Try again.') });
    }
  },

  tick: () => {
    const { currentRide } = get();
    if (!currentRide) return;
    const next = withMotion(currentRide, Date.now());
    if (next !== currentRide) set({ currentRide: next });
  },

  poll: async () => {
    const session = useAuthStore.getState().session;
    if (!session) return;
    const { currentRide, isDemoRequest } = get();
    if (isDemoRequest) return;

    try {
      if (currentRide) {
        const raw = await ridesApi.byId(currentRide.id);
        const fresh = toRide(raw);
        const sameStatus = fresh.status === currentRide.status;
        set({
          currentRide: sameStatus
            ? {
                ...fresh,
                progress: currentRide.progress,
                driverPosition: currentRide.driverPosition,
                pickupOrigin: currentRide.pickupOrigin,
              }
            : {
                ...fresh,
                // Fix the start of the pickup route once, so the map path stays steady.
                pickupOrigin: fresh.status === 'arriving' ? fresh.driverPosition : fresh.pickupOrigin,
              },
        });
      } else {
        const raw = session.role === 'driver' ? await driverApi.activeRide() : await ridesApi.active();
        if (raw) set({ currentRide: toRide(raw) });
      }
    } catch (error) {
      // The ride belongs to another account (for example after a sign-in as the
      // other side). Drop it so the offers below are not blocked.
      if (error instanceof ApiError && (error.status === 403 || error.status === 404)) {
        set({ currentRide: null, offer: null });
      }
    }

    if (session.role === 'driver') await get().refreshOffers();
  },

  resetAll: () => {
    declinedOffers.clear();
    set({ currentRide: null, offer: null, offers: [], history: [], payments: [], isDemoRequest: false });
  },
}));

export const activeRide = (ride: Ride | null) =>
  ride && !['completed', 'cancelled'].includes(ride.status) ? ride : null;

export const ridePickupLabel = (place: Place) => place.name;
