import type { LatLng } from '@/types';

const EARTH_RADIUS_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;

export function distanceKm(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLng / 2) * Math.sin(dLng / 2) * Math.cos(lat1) * Math.cos(lat2);
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function interpolate(a: LatLng, b: LatLng, t: number): LatLng {
  const clamped = Math.max(0, Math.min(1, t));
  return {
    latitude: a.latitude + (b.latitude - a.latitude) * clamped,
    longitude: a.longitude + (b.longitude - a.longitude) * clamped,
  };
}

export function midpoint(a: LatLng, b: LatLng): LatLng {
  return interpolate(a, b, 0.5);
}

/** Bounding box covering a set of points, padded by a ratio of its span. */
export function boundsOf(points: LatLng[], padding = 0.28) {
  const lats = points.map((p) => p.latitude);
  const lngs = points.map((p) => p.longitude);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const latPad = Math.max((maxLat - minLat) * padding, 0.004);
  const lngPad = Math.max((maxLng - minLng) * padding, 0.004);
  return {
    minLat: minLat - latPad,
    maxLat: maxLat + latPad,
    minLng: minLng - lngPad,
    maxLng: maxLng + lngPad,
    center: { latitude: (minLat + maxLat) / 2, longitude: (minLng + maxLng) / 2 },
  };
}

/** Total length of a polyline, in kilometres. */
export function pathLengthKm(points: LatLng[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    total += distanceKm(points[i - 1], points[i]);
  }
  return total;
}

/** Position along a polyline at fraction t (0..1) of its length. */
export function pointAlongPath(points: LatLng[], t: number): LatLng {
  if (points.length === 0) return { latitude: 0, longitude: 0 };
  if (points.length === 1) return points[0];
  const clamped = Math.max(0, Math.min(1, t));
  const total = pathLengthKm(points);
  if (total === 0) return points[0];
  const target = total * clamped;
  let travelled = 0;
  for (let i = 1; i < points.length; i += 1) {
    const segment = distanceKm(points[i - 1], points[i]);
    if (travelled + segment >= target) {
      const localT = segment === 0 ? 0 : (target - travelled) / segment;
      return interpolate(points[i - 1], points[i], localT);
    }
    travelled += segment;
  }
  return points[points.length - 1];
}

/**
 * Builds a deterministic, road-like polyline between two points.
 *
 * The mock layer has no routing provider yet, so we bend the straight line into
 * a plausible 3-point street path. `seed` keeps a given ride's shape stable
 * across re-renders. Swap for a Directions API result later — callers only rely
 * on the `LatLng[]` shape.
 */
export function buildRoute(from: LatLng, to: LatLng, seed = 1): LatLng[] {
  const bend = ((seed % 7) - 3) / 3; // -1..1
  const dLat = to.latitude - from.latitude;
  const dLng = to.longitude - from.longitude;
  const normal = { lat: -dLng, lng: dLat };

  const p1 = interpolate(from, to, 0.34);
  const p2 = interpolate(from, to, 0.68);
  const amount = 0.16 * (0.55 + Math.abs(bend) * 0.45) * Math.sign(bend || 1);

  const points: LatLng[] = [
    from,
    {
      latitude: p1.latitude + normal.lat * amount,
      longitude: p1.longitude + normal.lng * amount,
    },
    {
      latitude: p2.latitude + normal.lat * amount * 0.5,
      longitude: p2.longitude + normal.lng * amount * 0.5,
    },
    to,
  ];

  // Densify so marker rotation and progress feel smooth.
  const dense: LatLng[] = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    for (let s = 0; s < 8; s += 1) {
      dense.push(interpolate(points[i], points[i + 1], s / 8));
    }
  }
  dense.push(points[points.length - 1]);
  return dense;
}

/** Approximate travel duration for a distance, in minutes (city traffic). */
export function durationForDistance(km: number, averageSpeedKph = 22): number {
  return Math.max(3, Math.round((km / averageSpeedKph) * 60 + 2));
}

/** Compass-style heading in degrees between two points, for marker rotation. */
export function bearing(a: LatLng, b: LatLng): number {
  const dLng = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (Math.atan2(y, x) * 180) / Math.PI;
}
