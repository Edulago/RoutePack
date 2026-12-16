import type { Coordinate } from '../domain/types';
import { districtLabels } from './network';
import { unproject } from './projection';

export type District = Coordinate & { name: string };

/** Districts without a label on the map, so it does not get crowded. */
const UNLABELED: District[] = [
  { name: 'Campina do Siqueira', lon: -49.3085, lat: -25.4445 },
  { name: 'Juvevê', lon: -49.2605, lat: -25.4135 },
  { name: 'Mossunguê', lon: -49.3245, lat: -25.4395 },
  { name: 'Orleans', lon: -49.3615, lat: -25.4255 },
  { name: 'São Braz', lon: -49.3515, lat: -25.4195 },
];

export const DISTRICTS: District[] = [
  ...districtLabels.map(({ text, point }) => ({ name: text, ...unproject(point) })),
  ...UNLABELED,
].toSorted((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
