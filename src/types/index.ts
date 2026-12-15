export type UserRole = 'passenger' | 'driver';

export interface LatLng {
  latitude: number;
  longitude: number;
}

export type PlaceKind = 'airport' | 'mall' | 'market' | 'landmark' | 'office' | 'residence' | 'hospital' | 'bus' | 'leisure';

export interface Place {
  id: string;
  name: string;
  /** Street / sector line shown under the name. */
  address: string;
  area: string;
  latitude: number;
  longitude: number;
  kind: PlaceKind;
}

export type VehicleCategoryId = 'moto' | 'economy' | 'comfort' | 'premium';

export interface VehicleCategory {
  id: VehicleCategoryId;
  name: string;
  tagline: string;
  capacity: number;
  /** Typical pickup ETA in minutes before a driver is assigned. */
  pickupEta: number;
  example: string;
  accent: string;
}

export interface Vehicle {
  id: string;
  categoryId: VehicleCategoryId;
  make: string;
  model: string;
  plate: string;
  color: string;
  year: number;
}

export interface Driver {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  initials: string;
  avatarColor: string;
  phone: string;
  rating: number;
  totalTrips: number;
  yearsActive: number;
  vehicle: Vehicle;
  position: LatLng;
  verified: boolean;
  languages: string[];
  bio?: string;
}

export interface Passenger {
  id: string;
  firstName: string;
  fullName: string;
  initials: string;
  avatarColor: string;
  phone: string;
  email?: string;
  rating: number;
  totalTrips: number;
  memberSince: string;
  home?: Place;
  work?: Place;
}

export type PaymentMethodId = 'cash' | 'mtn_momo' | 'airtel_money';

export interface PaymentMethod {
  id: PaymentMethodId;
  label: string;
  detail: string;
  description: string;
}

export type RideStatus =
  | 'searching'
  | 'accepted'
  | 'arriving'
  | 'arrived'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type CancellationReason =
  | 'waited_too_long'
  | 'changed_plans'
  | 'wrong_location'
  | 'driver_asked'
  | 'other';

export interface FareBreakdown {
  base: number;
  distance: number;
  time: number;
  booking: number;
  surgeLabel?: string;
  surge: number;
  discount: number;
  total: number;
  commission: number;
  driverEarnings: number;
  currency: string;
}

export interface RideRating {
  stars: number;
  review?: string;
  createdAt: string;
}

export interface Ride {
  id: string;
  reference: string;
  passengerId: string;
  passengerName: string;
  passengerInitials: string;
  passengerRating: number;
  driverId: string;
  /** The real driver from the server, when one is assigned. */
  driver?: Driver;
  categoryId: VehicleCategoryId;
  pickup: Place;
  destination: Place;
  distanceKm: number;
  durationMin: number;
  status: RideStatus;
  fare: FareBreakdown;
  paymentMethodId: PaymentMethodId;
  tripCode: string;
  requestedAt: string;
  acceptedAt?: string;
  arrivedAt?: string;
  startedAt?: string;
  completedAt?: string;
  cancelledAt?: string;
  cancellationReason?: CancellationReason;
  /** 0..1 progress along the pickup leg (arriving) or the trip (in_progress). */
  progress: number;
  driverPosition: LatLng;
  /** Where the assigned driver started, so the pickup route stays stable. */
  pickupOrigin?: LatLng;
  etaMin: number;
  remainingKm: number;
  driverEarnings: number;
  rating?: RideRating;
  simulated: boolean;
}

export interface RideOffer {
  id: string;
  passengerName: string;
  passengerInitials: string;
  passengerRating: number;
  pickup: Place;
  destination: Place;
  categoryId: VehicleCategoryId;
  distanceKm: number;
  durationMin: number;
  fare: number;
  distanceToPickupKm: number;
  etaToPickupMin: number;
  expiresAt: number;
  expiresInSec: number;
}

export interface SavedPlace {
  id: string;
  label: string;
  place: Place;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  type: 'ride' | 'payment' | 'promo' | 'system';
  read: boolean;
}

export interface PaymentRecord {
  id: string;
  rideId: string;
  methodId: PaymentMethodId;
  amount: number;
  status: 'paid' | 'pending' | 'failed';
  createdAt: string;
  reference: string;
}

export interface DriverDocument {
  id: string;
  name: string;
  description: string;
  status: 'verified' | 'pending' | 'missing' | 'expired';
  expiresOn?: string;
}

export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected';

export interface EarningsPoint {
  label: string;
  amount: number;
  trips: number;
}

export interface EarningsSummary {
  period: 'today' | 'week' | 'month';
  gross: number;
  commission: number;
  net: number;
  trips: number;
  distanceKm: number;
  onlineHours: number;
  /** Movement against the previous comparable period, in percent. */
  changePct: number;
  series: EarningsPoint[];
}

export interface EarningsEntry {
  id: string;
  rideId: string;
  date: string;
  passengerName: string;
  pickup: string;
  destination: string;
  gross: number;
  commission: number;
  net: number;
  methodId: PaymentMethodId;
}

export interface AuthSession {
  userId: string;
  role: UserRole;
  phone: string;
  signedInAt: string;
}

export interface DriverProfile {
  id: string;
  fullName: string;
  firstName: string;
  phone: string;
  email?: string;
  initials: string;
  avatarColor: string;
  rating: number;
  totalTrips: number;
  memberSince: string;
  verificationStatus: VerificationStatus;
  vehicle: Vehicle;
  documents: DriverDocument[];
  nationalId: string;
  licenceNumber: string;
  district: string;
  languages: string[];
  online: boolean;
}

export interface PassengerSettings {
  language: string;
  pushRides: boolean;
  pushPromos: boolean;
  emailReceipts: boolean;
  shareTripWithContacts: boolean;
}

export interface CountryCode {
  code: string;
  country: string;
  flag: string;
  dial: string;
}
