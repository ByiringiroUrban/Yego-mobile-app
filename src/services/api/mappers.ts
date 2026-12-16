import type {
  CancellationReason,
  Driver,
  DriverProfile,
  EarningsEntry,
  Passenger,
  PaymentMethodId,
  PaymentRecord,
  Place,
  PlaceKind,
  Ride,
  RideOffer,
  RideStatus,
  SavedPlace,
  VehicleCategoryId,
  Vehicle,
} from '@/types';
import { initialsOf } from '@/utils/format';
import type { ApiOffer, ApiPayment, ApiRide, ApiSavedPlace, ApiUser, ApiVehicle } from './types';

export function toPlace(raw: ApiRide['pickup']): Place {
  return {
    id: raw.id,
    name: raw.name,
    address: raw.address,
    area: raw.area,
    latitude: raw.latitude,
    longitude: raw.longitude,
    kind: raw.kind as PlaceKind,
  };
}

function toRideDriver(raw: ApiRide): Driver | undefined {
  if (!raw.driver) return undefined;
  const parts = raw.driver.fullName.split(' ');
  return {
    id: raw.driver.id,
    firstName: parts[0] || raw.driver.fullName,
    lastName: parts.slice(1).join(' '),
    fullName: raw.driver.fullName,
    initials: raw.driver.initials,
    avatarColor: raw.driver.avatarColor,
    phone: raw.driver.phone,
    rating: raw.driver.rating,
    totalTrips: raw.driver.totalTrips,
    yearsActive: 0,
    vehicle: raw.driver.vehicle
      ? {
          id: raw.driver.vehicle.id,
          categoryId: raw.driver.vehicle.categoryId as VehicleCategoryId,
          make: raw.driver.vehicle.make,
          model: raw.driver.vehicle.model,
          plate: raw.driver.vehicle.plate,
          color: raw.driver.vehicle.color,
          year: raw.driver.vehicle.year,
        }
      : {
          id: '',
          categoryId: raw.categoryId as VehicleCategoryId,
          make: '',
          model: '',
          plate: '',
          color: '',
          year: 0,
        },
    position: raw.driverPosition,
    verified: true,
    languages: [],
  };
}

export function toRide(raw: ApiRide): Ride {
  return {
    id: raw.id,
    reference: raw.reference,
    passengerId: raw.passengerId,
    passengerName: raw.passengerName,
    passengerInitials: raw.passengerInitials,
    passengerRating: raw.passengerRating,
    driverId: raw.driverId ?? '',
    driver: toRideDriver(raw),
    categoryId: raw.categoryId as VehicleCategoryId,
    pickup: toPlace(raw.pickup),
    destination: toPlace(raw.destination),
    distanceKm: raw.distanceKm,
    durationMin: raw.durationMin,
    status: raw.status as RideStatus,
    fare: {
      base: raw.fare.base,
      distance: raw.fare.distance,
      time: raw.fare.time,
      booking: raw.fare.booking,
      surge: raw.fare.surge,
      surgeLabel: raw.fare.surgeLabel ?? undefined,
      discount: raw.fare.discount,
      total: raw.fare.total,
      commission: raw.fare.commission,
      driverEarnings: raw.fare.driverEarnings,
      currency: raw.fare.currency,
    },
    paymentMethodId: raw.paymentMethodId as PaymentMethodId,
    tripCode: raw.tripCode,
    requestedAt: raw.requestedAt,
    acceptedAt: raw.acceptedAt ?? undefined,
    arrivedAt: raw.arrivedAt ?? undefined,
    startedAt: raw.startedAt ?? undefined,
    completedAt: raw.completedAt ?? undefined,
    cancelledAt: raw.cancelledAt ?? undefined,
    cancellationReason: (raw.cancellationReason as CancellationReason | null) ?? undefined,
    progress: raw.progress,
    driverPosition: raw.driverPosition,
    etaMin: raw.etaMin,
    remainingKm: raw.remainingKm,
    driverEarnings: raw.driverEarnings,
    rating: raw.rating
      ? { stars: raw.rating.stars, review: raw.rating.review ?? undefined, createdAt: raw.rating.createdAt }
      : undefined,
    simulated: false,
  };
}

export function toSavedPlace(raw: ApiSavedPlace): SavedPlace {
  return { id: raw.id, label: raw.label, place: toPlace(raw.place) };
}

/** A completed trip shown in the driver Earnings and Trips tabs. */
export function toEarningsEntry(raw: ApiRide): EarningsEntry {
  return {
    id: raw.id,
    rideId: raw.id,
    date: raw.completedAt ?? raw.requestedAt,
    passengerName: raw.passengerName,
    pickup: raw.pickup.name,
    destination: raw.destination.name,
    gross: raw.fare.total,
    commission: raw.fare.commission,
    net: raw.fare.driverEarnings,
    methodId: raw.paymentMethodId as PaymentMethodId,
  };
}

export function toOffer(raw: ApiOffer): RideOffer {
  return {
    id: raw.id,
    passengerName: raw.passengerName,
    passengerInitials: raw.passengerInitials,
    passengerRating: raw.passengerRating,
    pickup: toPlace(raw.pickup),
    destination: toPlace(raw.destination),
    categoryId: raw.categoryId as VehicleCategoryId,
    distanceKm: raw.distanceKm,
    durationMin: raw.durationMin,
    fare: raw.fare,
    distanceToPickupKm: raw.distanceToPickupKm,
    etaToPickupMin: raw.etaToPickupMin,
    expiresAt: raw.expiresAt,
    expiresInSec: raw.expiresInSec,
  };
}

export function toPayment(raw: ApiPayment): PaymentRecord {
  return {
    id: raw.id,
    rideId: raw.rideId,
    methodId: raw.methodId as PaymentMethodId,
    amount: raw.amount,
    status: raw.status as PaymentRecord['status'],
    createdAt: raw.createdAt,
    reference: raw.reference,
  };
}

export function toPassenger(user: ApiUser): Passenger {
  return {
    id: user.id,
    firstName: user.fullName.split(' ')[0] ?? user.fullName,
    fullName: user.fullName,
    initials: initialsOf(user.fullName),
    avatarColor: user.avatarColor,
    phone: user.phone,
    email: user.email ?? undefined,
    rating: user.rating,
    totalTrips: user.totalTrips,
    memberSince: user.memberSince,
  };
}

export function toVehicle(raw: ApiVehicle | null | undefined, fallback: Vehicle): Vehicle {
  if (!raw) return fallback;
  return {
    id: raw.id,
    categoryId: raw.categoryId as VehicleCategoryId,
    make: raw.make,
    model: raw.model,
    plate: raw.plate,
    color: raw.color,
    year: raw.year,
  };
}

/** Driver profile for the app. `fallback` keeps the vehicle and docs when offline. */
export function toDriverProfile(user: ApiUser, fallback: DriverProfile, state?: {
  vehicle: ApiVehicle | null;
  documents: { id: string; name: string; description: string; status: string; expiresOn?: string | null }[];
  verificationStatus: string;
  online: boolean;
}): DriverProfile {
  const fullName = user.fullName || fallback.fullName;
  return {
    ...fallback,
    id: user.id,
    fullName,
    firstName: fullName.split(' ')[0] ?? fullName,
    phone: user.phone,
    email: user.email ?? undefined,
    initials: initialsOf(fullName),
    avatarColor: user.avatarColor,
    rating: user.rating,
    totalTrips: user.totalTrips,
    memberSince: user.memberSince,
    verificationStatus: (state?.verificationStatus ?? user.verificationStatus) as DriverProfile['verificationStatus'],
    vehicle: toVehicle(state?.vehicle, fallback.vehicle),
    documents:
      state && state.documents.length > 0
        ? state.documents.map((doc) => ({
            id: doc.id,
            name: doc.name,
            description: doc.description,
            status: doc.status as DriverProfile['documents'][number]['status'],
            expiresOn: doc.expiresOn ?? undefined,
          }))
        : fallback.documents,
    nationalId: user.nationalId ?? fallback.nationalId,
    licenceNumber: user.licenceNumber ?? fallback.licenceNumber,
    district: user.district ?? fallback.district,
    languages: user.languages.length > 0 ? user.languages : fallback.languages,
    online: state?.online ?? fallback.online,
  };
}
