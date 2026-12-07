import type { LatLng } from '@/types';
import { seeded } from '@/utils/id';

/**
 * A lightweight, deterministic vector model of central Kigali.
 *
 * Why hand-rolled instead of a tile provider? The preview build must run
 * offline, on any device, with no API key — and a mock map keeps every ride
 * simulation reproducible. `MapCanvas` is the only consumer, so swapping in a
 * real map view later means replacing one component.
 */

export interface CityArea {
  key: string;
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
  kind: 'block' | 'blockAlt' | 'park' | 'water';
  rx?: number;
}

export interface CityRoad {
  key: string;
  points: LatLng[];
  kind: 'arterial' | 'primary' | 'secondary' | 'ring';
}

export interface CityLabel {
  key: string;
  position: LatLng;
  text: string;
  emphasis?: boolean;
}

export interface CityModel {
  areas: CityArea[];
  roads: CityRoad[];
  labels: CityLabel[];
}

const LAT_MIN = -1.9975;
const LAT_MAX = -1.8995;
const LNG_MIN = 30.028;
const LNG_MAX = 30.157;
const LAT_STEP = 0.0074;
const LNG_STEP = 0.0086;

const latLines: number[] = [];
for (let lat = LAT_MIN; lat <= LAT_MAX; lat += LAT_STEP) latLines.push(Math.round(lat * 100000) / 100000);
const lngLines: number[] = [];
for (let lng = LNG_MIN; lng <= LNG_MAX; lng += LNG_STEP) lngLines.push(Math.round(lng * 100000) / 100000);

function buildBlocks(): CityArea[] {
  const areas: CityArea[] = [];
  for (let i = 0; i < latLines.length - 1; i += 1) {
    for (let j = 0; j < lngLines.length - 1; j += 1) {
      // Leave irregular gaps so the grid reads like a real city, not graph paper.
      const density = seeded(i * 31 + j * 17);
      if (density < 0.13) continue;
      const insetLat = 0.0011 + seeded(i * 7 + j) * 0.0006;
      const insetLng = 0.0013 + seeded(i + j * 11) * 0.0007;
      areas.push({
        key: `b_${i}_${j}`,
        minLat: latLines[i] + insetLat,
        maxLat: latLines[i + 1] - insetLat,
        minLng: lngLines[j] + insetLng,
        maxLng: lngLines[j + 1] - insetLng,
        kind: (i * 3 + j) % 4 === 0 ? 'blockAlt' : 'block',
        rx: 1.6,
      });
    }
  }
  return areas;
}

function buildRoads(): CityRoad[] {
  const roads: CityRoad[] = [];

  latLines.forEach((lat, index) => {
    const bend = ((index % 3) - 1) * 0.0007;
    roads.push({
      key: `rh_${index}`,
      kind: index % 3 === 0 ? 'primary' : 'secondary',
      points: [
        { latitude: lat, longitude: LNG_MIN },
        { latitude: lat + bend, longitude: (LNG_MIN + LNG_MAX) / 2 },
        { latitude: lat, longitude: LNG_MAX },
      ],
    });
  });

  lngLines.forEach((lng, index) => {
    const bend = ((index % 4) - 1.5) * 0.0006;
    roads.push({
      key: `rv_${index}`,
      kind: index % 3 === 1 ? 'primary' : 'secondary',
      points: [
        { latitude: LAT_MIN, longitude: lng },
        { latitude: (LAT_MIN + LAT_MAX) / 2, longitude: lng + bend },
        { latitude: LAT_MAX, longitude: lng },
      ],
    });
  });

  // Main arterials, traced loosely over the real road network.
  roads.push({
    key: 'arterial_airport',
    kind: 'arterial',
    points: [
      { latitude: -1.9686, longitude: 30.1395 },
      { latitude: -1.9608, longitude: 30.1224 },
      { latitude: -1.9468, longitude: 30.1092 },
      { latitude: -1.9402, longitude: 30.0938 },
      { latitude: -1.949, longitude: 30.0588 },
    ],
  });
  roads.push({
    key: 'arterial_nyabugogo',
    kind: 'arterial',
    points: [
      { latitude: -1.9396, longitude: 30.0452 },
      { latitude: -1.9512, longitude: 30.0586 },
      { latitude: -1.9688, longitude: 30.0792 },
      { latitude: -1.9731, longitude: 30.098 },
    ],
  });
  roads.push({
    key: 'arterial_convention',
    kind: 'arterial',
    points: [
      { latitude: -1.9546, longitude: 30.0934 },
      { latitude: -1.9422, longitude: 30.0856 },
      { latitude: -1.9302, longitude: 30.0762 },
    ],
  });

  // Ring road around the city centre.
  const ring: LatLng[] = [];
  for (let step = 0; step <= 44; step += 1) {
    const angle = (step / 44) * Math.PI * 2;
    ring.push({
      latitude: -1.9477 + Math.sin(angle) * 0.0205,
      longitude: 30.0952 + Math.cos(angle) * 0.0285,
    });
  }
  roads.push({ key: 'ring', kind: 'ring', points: ring });

  return roads;
}

function buildAreas(): CityArea[] {
  return [
    ...buildBlocks(),
    { key: 'park_golf', minLat: -1.9472, maxLat: -1.9408, minLng: 30.0852, maxLng: 30.0928, kind: 'park', rx: 10 },
    { key: 'park_amahoro', minLat: -1.9384, maxLat: -1.9326, minLng: 30.1048, maxLng: 30.1118, kind: 'park', rx: 8 },
    { key: 'park_kacyiru', minLat: -1.9426, maxLat: -1.9374, minLng: 30.0782, maxLng: 30.0836, kind: 'park', rx: 8 },
    { key: 'park_kimironko', minLat: -1.9428, maxLat: -1.9372, minLng: 30.1202, maxLng: 30.1268, kind: 'park', rx: 8 },
    { key: 'water_nyarutarama', minLat: -1.9352, maxLat: -1.9306, minLng: 30.0966, maxLng: 30.1032, kind: 'water', rx: 12 },
    { key: 'water_wetland', minLat: -1.9562, maxLat: -1.9448, minLng: 30.0432, maxLng: 30.0482, kind: 'water', rx: 14 },
  ];
}

function buildLabels(): CityLabel[] {
  return [
    { key: 'lbl_kimironko', position: { latitude: -1.9394, longitude: 30.1235 }, text: 'Kimironko' },
    { key: 'lbl_remera', position: { latitude: -1.9378, longitude: 30.1085 }, text: 'Remera' },
    { key: 'lbl_nyarutarama', position: { latitude: -1.9328, longitude: 30.0982 }, text: 'Nyarutarama' },
    { key: 'lbl_kacyiru', position: { latitude: -1.9402, longitude: 30.0812 }, text: 'Kacyiru' },
    { key: 'lbl_kimihurura', position: { latitude: -1.9562, longitude: 30.0902 }, text: 'Kimihurura' },
    { key: 'lbl_cbd', position: { latitude: -1.9502, longitude: 30.0578 }, text: 'CBD', emphasis: true },
    { key: 'lbl_nyabugogo', position: { latitude: -1.9376, longitude: 30.0446 }, text: 'Nyabugogo' },
    { key: 'lbl_kicukiro', position: { latitude: -1.9758, longitude: 30.0988 }, text: 'Kicukiro' },
    { key: 'lbl_kanombe', position: { latitude: -1.9662, longitude: 30.1332 }, text: 'Kanombe' },
    { key: 'lbl_gikondo', position: { latitude: -1.9782, longitude: 30.0728 }, text: 'Gikondo' },
    { key: 'lbl_kagugu', position: { latitude: -1.9188, longitude: 30.0752 }, text: 'Kagugu' },
    { key: 'lbl_gisozi', position: { latitude: -1.9252, longitude: 30.0618 }, text: 'Gisozi' },
    { key: 'lbl_rebero', position: { latitude: -1.9772, longitude: 30.0518 }, text: 'Rebero' },
  ];
}

let cached: CityModel | null = null;

/** Built once per app session — the geometry is immutable. */
export function buildCity(): CityModel {
  if (cached) return cached;
  cached = { areas: buildAreas(), roads: buildRoads(), labels: buildLabels() };
  return cached;
}
