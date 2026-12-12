export type Point = { lat: number; lon: number };
export type LocationVerdict = 'accept' | 'accept_flag' | 'reject';

const EARTH_RADIUS_M = 6_371_000;
const VAGUE_ABOVE_M = 200;
const MAX_ERROR_OUTSIDE_M = 500;

export function distanceM(a: Point, b: Point): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

export function decideLocation(distance: number, accuracyM: number, radiusM: number): LocationVerdict {
  if (distance <= radiusM) return accuracyM > VAGUE_ABOVE_M ? 'accept_flag' : 'accept';
  if (distance - accuracyM <= radiusM && accuracyM <= MAX_ERROR_OUTSIDE_M) return 'accept_flag';
  return 'reject';
}
