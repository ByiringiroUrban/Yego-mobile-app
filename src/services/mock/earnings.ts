import type { EarningsEntry, EarningsSummary, PaymentMethodId } from '@/types';
import { PRICING_CONFIG } from '@/services/pricing';

const commission = (gross: number) => Math.round(gross * PRICING_CONFIG.commissionRate);

function summary(
  period: EarningsSummary['period'],
  gross: number,
  trips: number,
  distanceKm: number,
  onlineHours: number,
  changePct: number,
  series: { label: string; amount: number; trips: number }[],
): EarningsSummary {
  const fee = commission(gross);
  return {
    period,
    gross,
    commission: fee,
    net: gross - fee,
    trips,
    distanceKm,
    onlineHours,
    changePct,
    series,
  };
}

export const MOCK_EARNINGS: Record<EarningsSummary['period'], EarningsSummary> = {
  today: summary('today', 28400, 7, 61.4, 6.5, 12.4, [
    { label: '07h', amount: 2400, trips: 1 },
    { label: '09h', amount: 4200, trips: 1 },
    { label: '11h', amount: 3600, trips: 1 },
    { label: '13h', amount: 5200, trips: 1 },
    { label: '15h', amount: 2800, trips: 1 },
    { label: '17h', amount: 6100, trips: 1 },
    { label: '19h', amount: 4100, trips: 1 },
  ]),
  week: summary('week', 186600, 48, 402.8, 41.2, 8.1, [
    { label: 'Mon', amount: 22400, trips: 6 },
    { label: 'Tue', amount: 26100, trips: 7 },
    { label: 'Wed', amount: 19800, trips: 5 },
    { label: 'Thu', amount: 31200, trips: 8 },
    { label: 'Fri', amount: 34600, trips: 9 },
    { label: 'Sat', amount: 28900, trips: 8 },
    { label: 'Sun', amount: 23600, trips: 5 },
  ]),
  month: summary('month', 742300, 191, 1604.5, 164, -3.2, [
    { label: 'W1', amount: 168400, trips: 44 },
    { label: 'W2', amount: 191200, trips: 49 },
    { label: 'W3', amount: 176500, trips: 45 },
    { label: 'W4', amount: 206200, trips: 53 },
    { label: 'W5', amount: 0, trips: 0 },
    { label: 'W6', amount: 0, trips: 0 },
    { label: 'W7', amount: 0, trips: 0 },
  ]),
};

const ENTRY_SEEDS: {
  hoursAgo: number;
  passengerName: string;
  pickup: string;
  destination: string;
  gross: number;
  methodId: PaymentMethodId;
}[] = [
  { hoursAgo: 1, passengerName: 'Clarisse M.', pickup: 'Kimironko Market', destination: 'Kigali CBD', gross: 4150, methodId: 'mtn_momo' },
  { hoursAgo: 3, passengerName: 'Yves K.', pickup: 'Kigali Heights', destination: 'Amahoro Stadium', gross: 2900, methodId: 'cash' },
  { hoursAgo: 5, passengerName: 'Nadine U.', pickup: 'Remera', destination: 'Kacyiru', gross: 3600, methodId: 'airtel_money' },
  { hoursAgo: 7, passengerName: 'Samuel B.', pickup: 'Nyabugogo', destination: 'Vision City', gross: 5200, methodId: 'mtn_momo' },
  { hoursAgo: 26, passengerName: 'Grace I.', pickup: 'Kicukiro Centre', destination: 'Kigali Airport', gross: 6800, methodId: 'mtn_momo' },
  { hoursAgo: 31, passengerName: 'Pascal N.', pickup: 'Kigali Convention Centre', destination: 'Gikondo', gross: 4700, methodId: 'cash' },
  { hoursAgo: 49, passengerName: 'Divine M.', pickup: 'Nyarutarama', destination: 'Sonatube', gross: 3400, methodId: 'airtel_money' },
  { hoursAgo: 55, passengerName: 'Olivier R.', pickup: 'Chez Lando', destination: 'Inema Arts Centre', gross: 2700, methodId: 'cash' },
];

export const MOCK_EARNINGS_HISTORY: EarningsEntry[] = ENTRY_SEEDS.map((seed, index) => {
  const date = new Date();
  date.setHours(date.getHours() - seed.hoursAgo);
  return {
    id: `ern_${index + 1}`,
    rideId: `ride_ern_${index + 1}`,
    date: date.toISOString(),
    passengerName: seed.passengerName,
    pickup: seed.pickup,
    destination: seed.destination,
    gross: seed.gross,
    commission: commission(seed.gross),
    net: seed.gross - commission(seed.gross),
    methodId: seed.methodId,
  };
});

/** Driver trips list built from the same entries, for the Trips tab. */
export const MOCK_DRIVER_TRIPS = MOCK_EARNINGS_HISTORY.map((entry) => ({
  ...entry,
  status: 'completed' as const,
}));
