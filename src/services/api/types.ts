/** Shape of the user JSON the API returns (see backend/app/serializers.py). */
export interface ApiUser {
  id: string;
  phone: string;
  fullName: string;
  role: 'passenger' | 'driver';
  email?: string | null;
  rating: number;
  totalTrips: number;
  avatarColor: string;
  memberSince: string;
  verificationStatus: 'unverified' | 'pending' | 'verified' | 'rejected';
  isDriver?: boolean;
  languages: string[];
  nationalId?: string | null;
  licenceNumber?: string | null;
  district?: string | null;
}

export interface ApiVehicle {
  id: string;
  categoryId: string;
  make: string;
  model: string;
  plate: string;
  color: string;
  year: number;
}

export interface ApiDocument {
  id: string;
  name: string;
  description: string;
  status: 'verified' | 'pending' | 'missing' | 'expired';
  expiresOn?: string | null;
}

export interface ApiDriverState {
  online: boolean;
  availability: { autoAccept: boolean; categories: string[]; maxPickupKm: number };
  position: { latitude: number; longitude: number } | null;
  vehicle: ApiVehicle | null;
  documents: ApiDocument[];
  verificationStatus: ApiUser['verificationStatus'];
  today: {
    period: string;
    gross: number;
    commission: number;
    net: number;
    trips: number;
    distanceKm: number;
    onlineHours: number;
    changePct: number;
  };
}

export interface ApiPlace {
  id: string;
  name: string;
  address: string;
  area: string;
  latitude: number;
  longitude: number;
  kind: string;
}

export interface ApiSavedPlace {
  id: string;
  label: string;
  place: ApiPlace;
}

export interface ApiEarnings {
  period: string;
  gross: number;
  commission: number;
  net: number;
  trips: number;
  distanceKm: number;
  onlineHours: number;
  changePct: number;
  series: { label: string; amount: number; trips: number }[];
}

export interface ApiRideDriver {
  id: string;
  fullName: string;
  initials: string;
  rating: number;
  totalTrips: number;
  phone: string;
  avatarColor: string;
  vehicle: ApiVehicle | null;
}

export interface ApiRide {
  id: string;
  reference: string;
  passengerId: string;
  passengerName: string;
  passengerInitials: string;
  passengerRating: number;
  driverId: string | null;
  driver?: ApiRideDriver | null;
  categoryId: string;
  pickup: ApiPlace;
  destination: ApiPlace;
  distanceKm: number;
  durationMin: number;
  status: 'searching' | 'arriving' | 'arrived' | 'in_progress' | 'completed' | 'cancelled';
  fare: {
    base: number;
    distance: number;
    time: number;
    booking: number;
    surgeLabel?: string | null;
    surge: number;
    discount: number;
    total: number;
    commission: number;
    driverEarnings: number;
    currency: string;
  };
  paymentMethodId: string;
  tripCode: string;
  requestedAt: string;
  acceptedAt?: string | null;
  arrivedAt?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  cancelledAt?: string | null;
  cancellationReason?: string | null;
  progress: number;
  driverPosition: { latitude: number; longitude: number };
  etaMin: number;
  remainingKm: number;
  driverEarnings: number;
  rating?: { stars: number; review?: string | null; createdAt: string } | null;
}

export interface ApiOffer {
  id: string;
  passengerName: string;
  passengerInitials: string;
  passengerRating: number;
  pickup: ApiRide['pickup'];
  destination: ApiRide['destination'];
  categoryId: string;
  distanceKm: number;
  durationMin: number;
  fare: number;
  distanceToPickupKm: number;
  etaToPickupMin: number;
  expiresAt: number;
  expiresInSec: number;
}

export interface ApiPayment {
  id: string;
  rideId: string;
  methodId: string;
  amount: number;
  status: string;
  reference: string;
  createdAt: string;
}
