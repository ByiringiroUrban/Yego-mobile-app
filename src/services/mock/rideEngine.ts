import type { Driver, LatLng, PaymentMethodId, Place, Ride, RideOffer, VehicleCategoryId } from '@/types';
import { SIM } from '@/constants/config';
import { estimateFare } from '@/services/pricing';
import { buildRoute, distanceKm, durationForDistance, pointAlongPath } from '@/utils/geo';
import { createId, createRideReference, createTripCode, hashString } from '@/utils/id';
import { MOCK_PASSENGER } from './people';

export interface CreateRideInput {
  pickup: Place;
  destination: Place;
  categoryId: VehicleCategoryId;
  paymentMethodId: PaymentMethodId;
  passengerName?: string;
  passengerInitials?: string;
  passengerRating?: number;
}

/** Deterministic seed so a ride keeps the same route shape on every render. */
export function rideSeed(rideId: string): number {
  return hashString(rideId) % 97;
}

/** Road-like path the driver follows to reach the passenger. */
export function pickupRoute(ride: Ride): LatLng[] {
  return buildRoute(ride.pickupOrigin ?? ride.driverPosition, ride.pickup, rideSeed(ride.id));
}

/** Road-like path from pickup to destination. */
export function tripRoute(ride: Ride): LatLng[] {
  return buildRoute(ride.pickup, ride.destination, rideSeed(ride.id) + 11);
}

export function createRide(input: CreateRideInput): Ride {
  const km = Math.round(distanceKm(input.pickup, input.destination) * 1.28 * 10) / 10;
  const minutes = durationForDistance(km);
  const fare = estimateFare({ categoryId: input.categoryId, distanceKm: km, durationMin: minutes });

  return {
    id: createId('ride'),
    reference: createRideReference(),
    passengerId: MOCK_PASSENGER.id,
    passengerName: input.passengerName ?? MOCK_PASSENGER.fullName,
    passengerInitials: input.passengerInitials ?? MOCK_PASSENGER.initials,
    passengerRating: input.passengerRating ?? MOCK_PASSENGER.rating,
    driverId: '',
    categoryId: input.categoryId,
    pickup: input.pickup,
    destination: input.destination,
    distanceKm: km,
    durationMin: minutes,
    status: 'searching',
    fare,
    paymentMethodId: input.paymentMethodId,
    tripCode: createTripCode(),
    requestedAt: new Date().toISOString(),
    progress: 0,
    driverPosition: input.pickup,
    etaMin: minutes,
    remainingKm: km,
    driverEarnings: fare.driverEarnings,
    simulated: true,
  };
}

/** Attaches a driver and turns the ride into the "driver on the way" state. */
export function assignDriver(ride: Ride, driver: Driver): Ride {
  const distanceToPickup = distanceKm(driver.position, ride.pickup);
  const eta = Math.max(2, durationForDistance(distanceToPickup, 18));
  return {
    ...ride,
    driverId: driver.id,
    status: 'arriving',
    acceptedAt: new Date().toISOString(),
    driverPosition: driver.position,
    pickupOrigin: driver.position,
    etaMin: eta,
    progress: 0,
  };
}

/**
 * Advances an in-flight ride on each simulation tick.
 * Pure: given the same ride and clock it always produces the same result.
 */
export function advanceRide(ride: Ride, now = Date.now()): Ride {
  if (ride.status === 'arriving' || ride.status === 'accepted') {
    const started = new Date(ride.acceptedAt ?? ride.requestedAt).getTime();
    const progress = Math.min(1, (now - started) / (SIM.arrivingLegSeconds * 1000));
    const route = pickupRoute(ride);
    const position = pointAlongPath(route, progress);

    if (progress >= 1) {
      return {
        ...ride,
        status: 'arrived',
        arrivedAt: new Date(now).toISOString(),
        progress: 1,
        driverPosition: ride.pickup,
        etaMin: 0,
        remainingKm: ride.distanceKm,
      };
    }

    return {
      ...ride,
      status: 'arriving',
      progress,
      driverPosition: position,
      etaMin: Math.max(1, Math.ceil((1 - progress) * (ride.etaMin || 4))),
      remainingKm: ride.distanceKm,
    };
  }

  if (ride.status === 'in_progress') {
    const started = new Date(ride.startedAt ?? now).getTime();
    const total = Math.max(SIM.tripLegSeconds * 1000, 1000);
    const progress = Math.min(1, (now - started) / total);
    const route = tripRoute(ride);
    const position = pointAlongPath(route, progress);
    const remainingKm = Math.max(0, ride.distanceKm * (1 - progress));
    const etaMin = Math.max(0, Math.ceil(ride.durationMin * (1 - progress)));

    if (progress >= 1) {
      return {
        ...ride,
        status: 'completed',
        progress: 1,
        completedAt: new Date(now).toISOString(),
        driverPosition: ride.destination,
        remainingKm: 0,
        etaMin: 0,
      };
    }

    return { ...ride, progress, driverPosition: position, remainingKm, etaMin };
  }

  return ride;
}

/** Offer sent to a nearby online driver. */
export function buildOffer(ride: Ride, driver: Driver, windowSec = SIM.offerWindowSec): RideOffer {
  const distanceToPickup = distanceKm(driver.position, ride.pickup);
  return {
    id: createId('offer'),
    passengerName: ride.passengerName,
    passengerInitials: ride.passengerInitials,
    passengerRating: ride.passengerRating,
    pickup: ride.pickup,
    destination: ride.destination,
    categoryId: ride.categoryId,
    distanceKm: ride.distanceKm,
    durationMin: ride.durationMin,
    fare: ride.fare.driverEarnings,
    distanceToPickupKm: Math.round(distanceToPickup * 10) / 10,
    etaToPickupMin: Math.max(1, durationForDistance(distanceToPickup, 18)),
    expiresAt: Date.now() + windowSec * 1000,
    expiresInSec: windowSec,
  };
}

/** Marks the trip as started by the driver after code verification. */
export function startRide(ride: Ride): Ride {
  return {
    ...ride,
    status: 'in_progress',
    startedAt: new Date().toISOString(),
    progress: 0,
    remainingKm: ride.distanceKm,
    etaMin: ride.durationMin,
    driverPosition: ride.pickup,
  };
}

/** Completes the trip (driver ends it early or the route finishes). */
export function completeRide(ride: Ride): Ride {
  return {
    ...ride,
    status: 'completed',
    completedAt: new Date().toISOString(),
    progress: 1,
    remainingKm: 0,
    etaMin: 0,
    driverPosition: ride.destination,
  };
}

export function cancelRide(ride: Ride, reason: Ride['cancellationReason']): Ride {
  return {
    ...ride,
    status: 'cancelled',
    cancelledAt: new Date().toISOString(),
    cancellationReason: reason,
  };
}

/** Elapsed trip duration in minutes, for live and receipt surfaces. */
export function elapsedMinutes(ride: Ride): number {
  const start = ride.startedAt ? new Date(ride.startedAt).getTime() : 0;
  if (!start) return 0;
  const end = ride.completedAt ? new Date(ride.completedAt).getTime() : Date.now();
  return Math.max(1, Math.round((end - start) / 60000));
}
