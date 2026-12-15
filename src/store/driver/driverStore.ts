import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { EarningsEntry, EarningsSummary, Ride, VehicleCategoryId } from '@/types';
import { MOCK_EARNINGS } from '@/services/mock/earnings';
import { MOCK_DRIVER_SELF } from '@/services/mock/people';
import { driverApi } from '@/services/api/driver';
import { useAuthStore } from '@/store/auth/authStore';
import { createId } from '@/utils/id';
import { paymentLabel } from '@/constants/vehicles';

interface DriverState {
  isOnline: boolean;
  /** Earnings earned in this session, added on top of the mock today summary. */
  session: { gross: number; net: number; trips: number; distanceKm: number; entries: EarningsEntry[] };
  availability: {
    autoAccept: boolean;
    categories: VehicleCategoryId[];
    maxPickupKm: number;
  };
  earningsPeriod: EarningsSummary['period'];
  position: { latitude: number; longitude: number };

  setOnline: (value: boolean) => void;
  toggleOnline: () => void;
  setEarningsPeriod: (period: EarningsSummary['period']) => void;
  setAvailability: (patch: Partial<DriverState['availability']>) => void;
  recordCompletedTrip: (ride: Ride) => void;
  nudgePosition: (deltaLat: number, deltaLng: number) => void;
}

export const useDriverStore = create<DriverState>()(
  persist(
    (set, get) => ({
      isOnline: false,
      session: { gross: 0, net: 0, trips: 0, distanceKm: 0, entries: [] },
      availability: {
        autoAccept: false,
        categories: ['moto', 'economy', 'comfort', 'premium'],
        maxPickupKm: 12,
      },
      earningsPeriod: 'today',
      position: MOCK_DRIVER_SELF.position,

      setOnline: (isOnline) => {
        set({ isOnline });
        // The server decides which rides are offered to this driver.
        if (!useAuthStore.getState().session) return;
        const position = get().position;
        void driverApi.setOnline(isOnline, position).catch(() => {
          set({ isOnline: !isOnline });
        });
      },
      toggleOnline: () => get().setOnline(!get().isOnline),
      setEarningsPeriod: (earningsPeriod) => set({ earningsPeriod }),
      setAvailability: (patch) => {
        const previous = get().availability;
        const next = { ...previous, ...patch };
        set({ availability: next });
        if (!useAuthStore.getState().session) return;
        void driverApi.setAvailability(next).catch(() => {
          set({ availability: previous });
        });
      },

      recordCompletedTrip: (ride) => {
        const { session } = get();
        const entry: EarningsEntry = {
          id: createId('ern'),
          rideId: ride.id,
          date: new Date().toISOString(),
          passengerName: ride.passengerName,
          pickup: ride.pickup.name,
          destination: ride.destination.name,
          gross: ride.fare.total,
          commission: ride.fare.commission,
          net: ride.fare.driverEarnings,
          methodId: ride.paymentMethodId,
        };
        set({
          session: {
            gross: session.gross + ride.fare.total,
            net: session.net + ride.fare.driverEarnings,
            trips: session.trips + 1,
            distanceKm: Math.round((session.distanceKm + ride.distanceKm) * 10) / 10,
            entries: [entry, ...session.entries].slice(0, 20),
          },
        });
      },

      nudgePosition: (deltaLat, deltaLng) =>
        set({
          position: {
            latitude: get().position.latitude + deltaLat,
            longitude: get().position.longitude + deltaLng,
          },
        }),
    }),
    {
      name: 'genda-driver',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        isOnline: state.isOnline,
        session: state.session,
        availability: state.availability,
        earningsPeriod: state.earningsPeriod,
        position: state.position,
      }),
    },
  ),
);

/** Today's summary with live session totals folded in. */
export function useTodayEarnings(): EarningsSummary {
  const session = useDriverStore((s) => s.session);
  const base = MOCK_EARNINGS.today;
  return {
    ...base,
    gross: base.gross + session.gross,
    commission: base.commission + Math.round(session.gross - session.net),
    net: base.net + session.net,
    trips: base.trips + session.trips,
    distanceKm: Math.round((base.distanceKm + session.distanceKm) * 10) / 10,
  };
}

export function earningsForPeriod(period: EarningsSummary['period'], sessionDriver: { gross: number; net: number; trips: number; distanceKm: number }) {
  if (period === 'today') {
    const base = MOCK_EARNINGS.today;
    return {
      ...base,
      gross: base.gross + sessionDriver.gross,
      commission: base.commission + Math.round(sessionDriver.gross - sessionDriver.net),
      net: base.net + sessionDriver.net,
      trips: base.trips + sessionDriver.trips,
      distanceKm: Math.round((base.distanceKm + sessionDriver.distanceKm) * 10) / 10,
    };
  }
  return MOCK_EARNINGS[period];
}

export function methodLabelForEntry(entry: EarningsEntry): string {
  return paymentLabel(entry.methodId);
}
