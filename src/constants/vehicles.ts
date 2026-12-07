import type { PaymentMethod, VehicleCategory, VehicleCategoryId } from '@/types';

/**
 * Vehicle categories shown to passengers and drivers.
 * `accent` is used for category chips, map markers and the driver badge.
 */
export const VEHICLE_CATEGORIES: VehicleCategory[] = [
  {
    id: 'moto',
    name: 'Moto',
    tagline: 'Beat the traffic',
    capacity: 1,
    pickupEta: 3,
    example: 'Honda CG 125',
    accent: '#DE9416',
  },
  {
    id: 'economy',
    name: 'Economy',
    tagline: 'Everyday value',
    capacity: 4,
    pickupEta: 5,
    example: 'Toyota Aqua',
    accent: '#0C6B58',
  },
  {
    id: 'comfort',
    name: 'Comfort',
    tagline: 'More room to relax',
    capacity: 4,
    pickupEta: 6,
    example: 'Toyota RAV4',
    accent: '#2F6FE0',
  },
  {
    id: 'premium',
    name: 'Premium',
    tagline: 'Arrive in style',
    capacity: 4,
    pickupEta: 8,
    example: 'Mercedes E-Class',
    accent: '#6D45D9',
  },
];

export const VEHICLE_CATEGORY_MAP: Record<VehicleCategoryId, VehicleCategory> = VEHICLE_CATEGORIES.reduce(
  (acc, category) => ({ ...acc, [category.id]: category }),
  {} as Record<VehicleCategoryId, VehicleCategory>,
);

export function categoryName(id: VehicleCategoryId): string {
  return VEHICLE_CATEGORY_MAP[id].name;
}

export const PAYMENT_METHODS: PaymentMethod[] = [
  {
    id: 'cash',
    label: 'Cash',
    detail: 'Pay the driver directly',
    description: 'Hand the fare to your driver at the end of the trip.',
  },
  {
    id: 'mtn_momo',
    label: 'MTN Mobile Money',
    detail: '•••• 4821',
    description: 'Charged automatically to your MoMo wallet.',
  },
  {
    id: 'airtel_money',
    label: 'Airtel Money',
    detail: '•••• 1907',
    description: 'Charged automatically to your Airtel wallet.',
  },
];

export const PAYMENT_METHOD_MAP = PAYMENT_METHODS.reduce(
  (acc, method) => ({ ...acc, [method.id]: method }),
  {} as Record<PaymentMethod['id'], PaymentMethod>,
);

export type PaymentMethodId = PaymentMethod['id'];

export function paymentLabel(id: PaymentMethod['id']): string {
  return PAYMENT_METHOD_MAP[id].label;
}

export const cancellationReasons = [
  { id: 'waited_too_long', label: 'Driver is taking too long' },
  { id: 'changed_plans', label: 'I changed my plans' },
  { id: 'wrong_location', label: 'Wrong pickup location' },
  { id: 'driver_asked', label: 'Driver asked me to cancel' },
  { id: 'other', label: 'Other reason' },
] as const;

/** Mock driver verification documents. */
export const driverDocumentTemplates = [
  { id: 'national_id', name: 'National ID', description: 'Front and back photo of your Rwandan ID' },
  { id: 'licence', name: 'Driving licence', description: 'Category A or B licence, valid' },
  { id: 'insurance', name: 'Vehicle insurance', description: 'Comprehensive cover with Genda listed' },
  { id: 'roadworthy', name: 'Roadworthiness certificate', description: 'Annual inspection from RURA' },
  { id: 'photo', name: 'Driver photo', description: 'Recent passport-style photo' },
] as const;
