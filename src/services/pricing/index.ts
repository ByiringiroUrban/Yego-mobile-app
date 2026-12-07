import type { FareBreakdown, VehicleCategoryId } from '@/types';
import { roundFare } from '@/utils/format';

/**
 * Pricing rules live here so the tariff table can be replaced by a backend
 * price quote later without touching any screen.
 *
 * All amounts are in Rwandan francs (RWF).
 */
export interface CategoryPricing {
  /** Flag fall applied the moment the ride starts. */
  baseFare: number;
  /** Charged per kilometre travelled. */
  perKm: number;
  /** Charged per minute of estimated travel time. */
  perMin: number;
  /** Floor price for very short trips. */
  minimumFare: number;
  /** Fixed platform booking fee. */
  bookingFee: number;
}

export interface PricingConfig {
  currency: string;
  /** Applied when demand outpaces supply (configurable, 1 = no surge). */
  surge: number;
  surgeLabel?: string;
  /** Platform commission on the fare, 0.18 = 18%. */
  commissionRate: number;
  categories: Record<VehicleCategoryId, CategoryPricing>;
}

export const PRICING_CONFIG: PricingConfig = {
  currency: 'RWF',
  surge: 1,
  commissionRate: 0.18,
  categories: {
    moto: { baseFare: 400, perKm: 230, perMin: 25, minimumFare: 700, bookingFee: 100 },
    economy: { baseFare: 1000, perKm: 420, perMin: 55, minimumFare: 1500, bookingFee: 200 },
    comfort: { baseFare: 1500, perKm: 620, perMin: 75, minimumFare: 2200, bookingFee: 300 },
    premium: { baseFare: 2500, perKm: 900, perMin: 110, minimumFare: 3500, bookingFee: 500 },
  },
};

export interface EstimateInput {
  categoryId: VehicleCategoryId;
  distanceKm: number;
  durationMin: number;
  /** Optional promo discount, in RWF. */
  discount?: number;
  /** Overrides the configured surge for this quote. */
  surge?: number;
  surgeLabel?: string;
}

/**
 * Single source of truth for a fare quote. The same function feeds the vehicle
 * picker and the final receipt, so the two can never disagree.
 */
export function estimateFare({
  categoryId,
  distanceKm,
  durationMin,
  discount = 0,
  surge,
  surgeLabel,
}: EstimateInput): FareBreakdown {
  const config = PRICING_CONFIG;
  const rule = config.categories[categoryId];
  const surgeMultiplier = surge ?? config.surge;

  const base = rule.baseFare;
  const distance = rule.perKm * Math.max(distanceKm, 0);
  const time = rule.perMin * Math.max(durationMin, 0);
  const surgeAmount = (base + distance + time) * (surgeMultiplier - 1);
  const subtotal = base + distance + time + surgeAmount;
  const total = roundFare(Math.max(subtotal + rule.bookingFee - discount, rule.minimumFare));
  const commission = Math.round(total * config.commissionRate);

  return {
    base,
    distance: roundFare(distance),
    time: roundFare(time),
    booking: rule.bookingFee,
    surge: roundFare(surgeAmount),
    surgeLabel: surgeAmount > 0 ? surgeLabel ?? 'High demand' : undefined,
    discount: roundFare(discount),
    total,
    commission,
    driverEarnings: total - commission,
    currency: config.currency,
  };
}

/** Quick total only — handy for list rows. */
export function quoteTotal(categoryId: VehicleCategoryId, distanceKm: number, durationMin: number): number {
  return estimateFare({ categoryId, distanceKm, durationMin }).total;
}

export const commissionRate = () => PRICING_CONFIG.commissionRate;
