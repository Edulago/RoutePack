import type { Coordinate } from '../domain/types';

/** Point on the map plane. One unit is 10 meters. */
export type Point = { x: number; y: number };

export const UNITS_PER_KM = 100;

const ORIGIN: Coordinate = { lon: -49.285, lat: -25.45 };
const UNITS_PER_LON_DEGREE = 10060;
const UNITS_PER_LAT_DEGREE = 11080;

export const project = ({ lon, lat }: Coordinate): Point => ({
  x: (lon - ORIGIN.lon) * UNITS_PER_LON_DEGREE,
  y: (ORIGIN.lat - lat) * UNITS_PER_LAT_DEGREE,
});

export const unproject = ({ x, y }: Point): Coordinate => ({
  lon: ORIGIN.lon + x / UNITS_PER_LON_DEGREE,
  lat: ORIGIN.lat - y / UNITS_PER_LAT_DEGREE,
});

export const getDistance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
