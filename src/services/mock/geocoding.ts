import type { Coordinate } from '../../domain/types';
import { DISTRICTS } from '../../streetMap/districts';
import { project, unproject } from '../../streetMap/projection';

const CENTER_RADIUS = 300;
const SPREAD = 35;

/** Spreads the addresses of a district, always giving the same point to the same text. */
function getOffset(text: string) {
  const hash = [...text].reduce((total, letter) => (total * 31 + letter.charCodeAt(0)) % 9973, 7);
  const angle = (hash / 9973) * 2 * Math.PI;
  return { x: Math.cos(angle) * SPREAD, y: Math.sin(angle) * SPREAD };
}

/** Finds the district, not the street. Enough for a mock. */
export function geocode(address: string, district: string): Coordinate | null {
  const place = DISTRICTS.find(({ name }) => name === district);
  if (!place) return null;
  const center = project(place);
  const offset = getOffset(address);
  return unproject({ x: center.x + offset.x, y: center.y + offset.y });
}

export function getRegion(place: Coordinate) {
  const { x, y } = project(place);
  if (Math.hypot(x, y) < CENTER_RADIUS) return 'Centro';
  if (Math.abs(x) > Math.abs(y)) return x < 0 ? 'Oeste' : 'Leste';
  return y < 0 ? 'Norte' : 'Sul';
}
