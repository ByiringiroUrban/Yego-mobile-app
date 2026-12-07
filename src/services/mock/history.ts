import type { PaymentMethodId, Ride, RideStatus, VehicleCategoryId } from '@/types';
import { estimateFare } from '@/services/pricing';
import { buildRoute, distanceKm, durationForDistance } from '@/utils/geo';
import { createRideReference, createTripCode } from '@/utils/id';
import { MOCK_PASSENGER } from './people';
import { placeById } from './places';

interface HistorySeed {
  daysAgo: number;
  categoryId: VehicleCategoryId;
  pickupId: string;
  destinationId: string;
  driverId: string;
  status: RideStatus;
  paymentMethodId: PaymentMethodId;
  stars?: number;
  review?: string;
  cancellationReason?: Ride['cancellationReason'];
}

const SEEDS: HistorySeed[] = [
  {
    daysAgo: 2,
    categoryId: 'comfort',
    pickupId: 'place_convention',
    destinationId: 'place_airport',
    driverId: 'drv_102',
    status: 'completed',
    paymentMethodId: 'mtn_momo',
    stars: 5,
    review: 'Smooth ride and very helpful with the luggage. Thank you Aline!',
  },
  {
    daysAgo: 5,
    categoryId: 'moto',
    pickupId: 'place_kimironko',
    destinationId: 'place_cbd',
    driverId: 'drv_103',
    status: 'completed',
    paymentMethodId: 'cash',
    stars: 4,
    review: 'Fast, but took a bumpy shortcut.',
  },
  {
    daysAgo: 9,
    categoryId: 'economy',
    pickupId: 'place_amahoro',
    destinationId: 'place_heights',
    driverId: 'drv_107',
    status: 'completed',
    paymentMethodId: 'airtel_money',
    stars: 5,
  },
  {
    daysAgo: 14,
    categoryId: 'premium',
    pickupId: 'place_heights',
    destinationId: 'place_convention',
    driverId: 'drv_104',
    status: 'completed',
    paymentMethodId: 'mtn_momo',
    stars: 5,
    review: 'Spotless car and a very professional driver.',
  },
  {
    daysAgo: 21,
    categoryId: 'comfort',
    pickupId: 'place_cbd',
    destinationId: 'place_kimironko',
    driverId: 'drv_106',
    status: 'cancelled',
    paymentMethodId: 'cash',
    cancellationReason: 'waited_too_long',
  },
  {
    daysAgo: 27,
    categoryId: 'moto',
    pickupId: 'place_amahoro',
    destinationId: 'place_kicukiro',
    driverId: 'drv_105',
    status: 'completed',
    paymentMethodId: 'cash',
    stars: 4,
  },
];

function iso(daysAgo: number, hour = 9, minute = 20): string {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

function buildHistoryRide(seed: HistorySeed, index: number): Ride {
  const pickup = placeById(seed.pickupId);
  const destination = placeById(seed.destinationId);
  const km = Math.round(distanceKm(pickup, destination) * 1.28 * 10) / 10;
  const minutes = durationForDistance(km);
  const fare = estimateFare({ categoryId: seed.categoryId, distanceKm: km, durationMin: minutes });
  const requestedAt = iso(seed.daysAgo, 8 + index, 5);
  const completed = seed.status === 'completed';

  return {
    id: `ride_hist_${index + 1}`,
    reference: createRideReference(),
    passengerId: MOCK_PASSENGER.id,
    passengerName: MOCK_PASSENGER.fullName,
    passengerInitials: MOCK_PASSENGER.initials,
    passengerRating: MOCK_PASSENGER.rating,
    driverId: seed.driverId,
    categoryId: seed.categoryId,
    pickup,
    destination,
    distanceKm: km,
    durationMin: minutes,
    status: seed.status,
    fare,
    paymentMethodId: seed.paymentMethodId,
    tripCode: createTripCode(),
    requestedAt,
    acceptedAt: requestedAt,
    arrivedAt: iso(seed.daysAgo, 8 + index, 9),
    startedAt: completed ? iso(seed.daysAgo, 8 + index, 12) : undefined,
    completedAt: completed ? iso(seed.daysAgo, 8 + index, 12 + minutes) : undefined,
    cancelledAt: seed.status === 'cancelled' ? iso(seed.daysAgo, 8 + index, 18) : undefined,
    cancellationReason: seed.cancellationReason,
    progress: completed ? 1 : 0,
    driverPosition: buildRoute(pickup, destination, index + 3)[10],
    etaMin: 0,
    remainingKm: 0,
    driverEarnings: fare.driverEarnings,
    rating: seed.stars ? { stars: seed.stars, review: seed.review, createdAt: iso(seed.daysAgo) } : undefined,
    simulated: true,
  };
}

export const MOCK_RIDE_HISTORY: Ride[] = SEEDS.map(buildHistoryRide);

export const MOCK_NOTIFICATIONS = [
  {
    id: 'ntf_1',
    title: 'Trip receipt ready',
    body: 'Your Comfort trip to Kigali International Airport was paid with MTN Mobile Money.',
    createdAt: iso(2, 10, 5),
    type: 'payment' as const,
    read: false,
  },
  {
    id: 'ntf_2',
    title: 'Rate your last ride',
    body: 'How was your moto trip with Patrick? Your feedback keeps Genda safe.',
    createdAt: iso(5, 18, 40),
    type: 'ride' as const,
    read: false,
  },
  {
    id: 'ntf_3',
    title: 'Weekend offer: 20% off Comfort',
    body: 'Book a Comfort ride this weekend and save on trips across Kigali.',
    createdAt: iso(6, 9, 0),
    type: 'promo' as const,
    read: true,
  },
  {
    id: 'ntf_4',
    title: 'Your saved place was updated',
    body: 'Home is now set to Nyarutarama Lake. You can change it in Saved places.',
    createdAt: iso(11, 15, 25),
    type: 'system' as const,
    read: true,
  },
];
