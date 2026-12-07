import type { Driver, Passenger } from '@/types';
import { PLACES } from './places';

/** Signed-in passenger used across the passenger experience. */
export const MOCK_PASSENGER: Passenger = {
  id: 'psg_001',
  firstName: 'Aline',
  fullName: 'Aline Mutoni',
  initials: 'AM',
  avatarColor: '#0C6B58',
  phone: '788 145 902',
  email: 'aline.mutoni@gmail.com',
  rating: 4.9,
  totalTrips: 148,
  memberSince: 'March 2024',
};

/** Driver profile for the signed-in driver experience. */
export const MOCK_DRIVER_SELF: Driver = {
  id: 'drv_self',
  firstName: 'Jean',
  lastName: 'Bosco',
  fullName: 'Jean Bosco Habimana',
  initials: 'JB',
  avatarColor: '#0A5749',
  phone: '722 908 331',
  rating: 4.93,
  totalTrips: 2184,
  yearsActive: 4,
  verified: true,
  languages: ['Kinyarwanda', 'English', 'French'],
  bio: 'Kigali driver since 2021. I know every shortcut between Remera and the CBD.',
  position: { latitude: -1.9421, longitude: 30.0975 },
  vehicle: {
    id: 'veh_self',
    categoryId: 'comfort',
    make: 'Toyota',
    model: 'RAV4',
    plate: 'RAC 778 B',
    color: 'Pearl white',
    year: 2021,
  },
};

/**
 * Nearby drivers shown on the map and matched to rides.
 * Each has a stable position so the passenger sees familiar markers.
 */
export const MOCK_DRIVERS: Driver[] = [
  {
    id: 'drv_101',
    firstName: 'Emmanuel',
    lastName: 'Nkurunziza',
    fullName: 'Emmanuel Nkurunziza',
    initials: 'EN',
    avatarColor: '#0C6B58',
    phone: '788 220 415',
    rating: 4.88,
    totalTrips: 1320,
    yearsActive: 3,
    verified: true,
    languages: ['Kinyarwanda', 'English'],
    position: { latitude: -1.9492, longitude: 30.1043 },
    vehicle: {
      id: 'veh_101',
      categoryId: 'economy',
      make: 'Toyota',
      model: 'Aqua',
      plate: 'RAE 155 E',
      color: 'Silver',
      year: 2019,
    },
  },
  {
    id: 'drv_102',
    firstName: 'Aline',
    lastName: 'Uwase',
    fullName: 'Aline Uwase',
    initials: 'AU',
    avatarColor: '#2F6FE0',
    phone: '733 118 067',
    rating: 4.96,
    totalTrips: 2043,
    yearsActive: 4,
    verified: true,
    languages: ['Kinyarwanda', 'English', 'French'],
    position: { latitude: -1.9531, longitude: 30.0951 },
    vehicle: {
      id: 'veh_102',
      categoryId: 'comfort',
      make: 'Toyota',
      model: 'RAV4',
      plate: 'RAC 412 A',
      color: 'Graphite',
      year: 2021,
    },
  },
  {
    id: 'drv_103',
    firstName: 'Patrick',
    lastName: 'Nshimiyimana',
    fullName: 'Patrick Nshimiyimana',
    initials: 'PN',
    avatarColor: '#DE9416',
    phone: '786 443 902',
    rating: 4.79,
    totalTrips: 890,
    yearsActive: 2,
    verified: true,
    languages: ['Kinyarwanda', 'Swahili'],
    position: { latitude: -1.9401, longitude: 30.1128 },
    vehicle: {
      id: 'veh_103',
      categoryId: 'moto',
      make: 'Honda',
      model: 'CG 125',
      plate: 'RAB 233 C',
      color: 'Red',
      year: 2020,
    },
  },
  {
    id: 'drv_104',
    firstName: 'Diane',
    lastName: 'Mukamana',
    fullName: 'Diane Mukamana',
    initials: 'DM',
    avatarColor: '#6D45D9',
    phone: '788 771 240',
    rating: 4.99,
    totalTrips: 611,
    yearsActive: 2,
    verified: true,
    languages: ['Kinyarwanda', 'English'],
    position: { latitude: -1.9566, longitude: 30.0899 },
    vehicle: {
      id: 'veh_104',
      categoryId: 'premium',
      make: 'Mercedes-Benz',
      model: 'E-Class',
      plate: 'RAD 909 D',
      color: 'Obsidian black',
      year: 2022,
    },
  },
  {
    id: 'drv_105',
    firstName: 'Eric',
    lastName: 'Mugisha',
    fullName: 'Eric Mugisha',
    initials: 'EM',
    avatarColor: '#17915F',
    phone: '723 556 118',
    rating: 4.71,
    totalTrips: 452,
    yearsActive: 1,
    verified: true,
    languages: ['Kinyarwanda'],
    position: { latitude: -1.9338, longitude: 30.1063 },
    vehicle: {
      id: 'veh_105',
      categoryId: 'moto',
      make: 'TVS',
      model: 'HLX 125',
      plate: 'RAG 512 G',
      color: 'Blue',
      year: 2021,
    },
  },
  {
    id: 'drv_106',
    firstName: 'Claudine',
    lastName: 'Ishimwe',
    fullName: 'Claudine Ishimwe',
    initials: 'CI',
    avatarColor: '#C98413',
    phone: '788 640 733',
    rating: 4.9,
    totalTrips: 1105,
    yearsActive: 3,
    verified: true,
    languages: ['Kinyarwanda', 'English'],
    position: { latitude: -1.9662, longitude: 30.0862 },
    vehicle: {
      id: 'veh_106',
      categoryId: 'comfort',
      make: 'Toyota',
      model: 'Noah',
      plate: 'RAF 380 F',
      color: 'White',
      year: 2020,
    },
  },
  {
    id: 'drv_107',
    firstName: 'Sandrine',
    lastName: 'Ingabire',
    fullName: 'Sandrine Ingabire',
    initials: 'SI',
    avatarColor: '#0A5749',
    phone: '788 902 114',
    rating: 4.85,
    totalTrips: 738,
    yearsActive: 2,
    verified: true,
    languages: ['Kinyarwanda', 'French'],
    position: { latitude: -1.9535, longitude: 30.1181 },
    vehicle: {
      id: 'veh_107',
      categoryId: 'economy',
      make: 'Toyota',
      model: 'Vitz',
      plate: 'RAH 640 H',
      color: 'Champagne',
      year: 2018,
    },
  },
  {
    id: 'drv_108',
    firstName: 'Fabrice',
    lastName: 'Rwema',
    fullName: 'Fabrice Rwema',
    initials: 'FR',
    avatarColor: '#2F6FE0',
    phone: '733 208 556',
    rating: 4.82,
    totalTrips: 967,
    yearsActive: 3,
    verified: true,
    languages: ['Kinyarwanda', 'English'],
    position: { latitude: -1.9285, longitude: 30.0881 },
    vehicle: {
      id: 'veh_108',
      categoryId: 'economy',
      make: 'Suzuki',
      model: 'Swift',
      plate: 'RAJ 288 K',
      color: 'Deep blue',
      year: 2020,
    },
  },
];

export function driversForCategory(categoryId: Driver['vehicle']['categoryId']): Driver[] {
  return MOCK_DRIVERS.filter((driver) => driver.vehicle.categoryId === categoryId);
}

export function driverById(id: string): Driver {
  if (id === MOCK_DRIVER_SELF.id) return MOCK_DRIVER_SELF;
  return MOCK_DRIVERS.find((driver) => driver.id === id) ?? MOCK_DRIVERS[0];
}

/** Passenger identity attached to a ride offered to the driver. */
export const MOCK_REQUEST_PASSENGERS = [
  { name: 'Clarisse Mukamana', initials: 'CM', rating: 4.9 },
  { name: 'Yves Kagabo', initials: 'YK', rating: 4.8 },
  { name: 'Nadine Uwera', initials: 'NU', rating: 5 },
  { name: 'Samuel Bizimana', initials: 'SB', rating: 4.7 },
];

/** Pickup/destination pairs used to build incoming driver offers. */
export const MOCK_REQUEST_TRIPS = [
  { pickupId: 'place_kimironko', destinationId: 'place_cbd' },
  { pickupId: 'place_convention', destinationId: 'place_airport' },
  { pickupId: 'place_amahoro', destinationId: 'place_heights' },
  { pickupId: 'place_nyabugogo', destinationId: 'place_kicukiro' },
];

export function requestTripPlace(placeId: string) {
  return PLACES.find((place) => place.id === placeId) ?? PLACES[0];
}
