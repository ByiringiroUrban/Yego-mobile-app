import type { Place } from '@/types';

/**
 * Mock place database for Kigali. Coordinates are approximate real locations so
 * routes and distances feel plausible on the map.
 *
 * Replace with a Places/Directions provider when the backend arrives.
 */
export const PLACES: Place[] = [
  {
    id: 'place_airport',
    name: 'Kigali International Airport',
    address: 'KN 5 Rd, Kanombe',
    area: 'Kanombe',
    latitude: -1.9686,
    longitude: 30.1395,
    kind: 'airport',
  },
  {
    id: 'place_convention',
    name: 'Kigali Convention Centre',
    address: 'KG 2 Roundabout, Kimihurura',
    area: 'Kimihurura',
    latitude: -1.9546,
    longitude: 30.0934,
    kind: 'landmark',
  },
  {
    id: 'place_heights',
    name: 'Kigali Heights',
    address: 'KG 7 Ave, Kimihurura',
    area: 'Kimihurura',
    latitude: -1.9578,
    longitude: 30.0895,
    kind: 'mall',
  },
  {
    id: 'place_kimironko',
    name: 'Kimironko Market',
    address: 'KG 11 Ave, Kimironko',
    area: 'Kimironko',
    latitude: -1.9396,
    longitude: 30.1235,
    kind: 'market',
  },
  {
    id: 'place_nyabugogo',
    name: 'Nyabugogo Bus Park',
    address: 'KN 3 Rd, Nyabugogo',
    area: 'Nyabugogo',
    latitude: -1.9396,
    longitude: 30.0452,
    kind: 'bus',
  },
  {
    id: 'place_amahoro',
    name: 'Amahoro National Stadium',
    address: 'KG 17 Ave, Remera',
    area: 'Remera',
    latitude: -1.9355,
    longitude: 30.108,
    kind: 'leisure',
  },
  {
    id: 'place_cbd',
    name: 'Kigali CBD — Nyarugenge',
    address: 'KN 4 Ave, Nyarugenge',
    area: 'Nyarugenge',
    latitude: -1.949,
    longitude: 30.0588,
    kind: 'office',
  },
  {
    id: 'place_gikondo',
    name: 'Gikondo Business Park',
    address: 'KK 15 Rd, Gikondo',
    area: 'Gikondo',
    latitude: -1.9782,
    longitude: 30.073,
    kind: 'office',
  },
  {
    id: 'place_kacyiru',
    name: 'Kacyiru Sector Office',
    address: 'KG 7 Ave, Kacyiru',
    area: 'Kacyiru',
    latitude: -1.939,
    longitude: 30.082,
    kind: 'office',
  },
  {
    id: 'place_nyarutarama',
    name: 'Nyarutarama Lake',
    address: 'KG 9 Ave, Nyarutarama',
    area: 'Nyarutarama',
    latitude: -1.9333,
    longitude: 30.0995,
    kind: 'leisure',
  },
  {
    id: 'place_kicukiro',
    name: 'Kicukiro Centre',
    address: 'KK 11 Ave, Kicukiro',
    area: 'Kicukiro',
    latitude: -1.9731,
    longitude: 30.098,
    kind: 'market',
  },
  {
    id: 'place_visioncity',
    name: 'Vision City Estate',
    address: 'KG 43 St, Kagugu',
    area: 'Kagugu',
    latitude: -1.9174,
    longitude: 30.0736,
    kind: 'residence',
  },
  {
    id: 'place_kingfaisal',
    name: 'King Faisal Hospital',
    address: 'KG 544 St, Kacyiru',
    area: 'Kacyiru',
    latitude: -1.9448,
    longitude: 30.0925,
    kind: 'hospital',
  },
  {
    id: 'place_inema',
    name: 'Inema Arts Centre',
    address: 'KG 563 St, Kacyiru',
    area: 'Kacyiru',
    latitude: -1.9298,
    longitude: 30.0762,
    kind: 'leisure',
  },
  {
    id: 'place_chezlando',
    name: 'Chez Lando Hotel',
    address: 'KG 11 Ave, Remera',
    area: 'Remera',
    latitude: -1.9432,
    longitude: 30.1092,
    kind: 'landmark',
  },
  {
    id: 'place_sonatube',
    name: 'Sonatube — Gikondo',
    address: 'KK 30 Rd, Gikondo',
    area: 'Gikondo',
    latitude: -1.9645,
    longitude: 30.0818,
    kind: 'landmark',
  },
  {
    id: 'place_rebero',
    name: 'Rebero Viewpoint',
    address: 'KK 35 Rd, Rebero',
    area: 'Rebero',
    latitude: -1.9765,
    longitude: 30.0532,
    kind: 'leisure',
  },
  {
    id: 'place_mtncenter',
    name: 'MTN Centre Nyarutarama',
    address: 'KG 7 Ave, Nyarutarama',
    area: 'Nyarutarama',
    latitude: -1.9356,
    longitude: 30.0938,
    kind: 'office',
  },
];

export const PLACE_MAP: Record<string, Place> = PLACES.reduce(
  (acc, place) => ({ ...acc, [place.id]: place }),
  {} as Record<string, Place>,
);

export const HOME_PLACE = PLACES.find((p) => p.id === 'place_nyarutarama')!;
export const WORK_PLACE = PLACES.find((p) => p.id === 'place_convention')!;

/** The "current location" used by the simulated device GPS. */
export const SIMULATED_DEVICE_LOCATION = {
  latitude: -1.9448,
  longitude: 30.1016,
  label: 'Kimironko Road',
  area: 'Remera',
};

export function placeById(id: string): Place {
  return PLACE_MAP[id] ?? PLACES[0];
}

export function searchPlaces(query: string, limit = 6): Place[] {
  const q = query.trim().toLowerCase();
  if (!q) return PLACES.slice(0, limit);
  const scored = PLACES.map((place) => {
    const name = place.name.toLowerCase();
    const area = place.area.toLowerCase();
    let score = 0;
    if (name.startsWith(q)) score += 3;
    if (name.includes(q)) score += 2;
    if (area.includes(q)) score += 2;
    if (place.address.toLowerCase().includes(q)) score += 1;
    return { place, score };
  })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((entry) => entry.place);
}

export const POPULAR_PLACES = PLACES.filter((p) =>
  ['place_airport', 'place_convention', 'place_kimironko', 'place_cbd', 'place_heights'].includes(p.id),
);
