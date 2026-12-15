import { shapes } from '../streetMap/network';
import { MapLayer } from './MapLayer';
import type { Viewport } from './viewport';

/** Bigger zoom, thicker roads, within limits. */
const getRoadFactor = (scale: number) => Math.min(1.7, Math.max(0.75, Math.sqrt(scale / 0.5)));

/** Each road is drawn twice: a gray border and a white line on top. */
export function StreetLayer({ viewport }: { viewport: Viewport }) {
  const factor = getRoadFactor(viewport.scale);
  const toMapUnits = (pixels: number) => pixels / viewport.scale;
  const border = (pixels: number, extra: number) => toMapUnits(pixels * factor + extra);

  return (
    <MapLayer viewport={viewport}>
      <path d={shapes.parks} fill="#d3e5d6" stroke="none" />
      <path d={shapes.water} fill="#bfd9ea" stroke="none" />
      <path d={shapes.streets} stroke="#dde1e6" strokeWidth={border(1.6, 1.1)} />
      <path d={shapes.streets} stroke="#fff" strokeWidth={border(1.6, 0)} />
      <path d={shapes.avenues} stroke="#cdd3da" strokeWidth={border(3.4, 1.4)} />
      <path d={shapes.highways} stroke="#b9c1ca" strokeWidth={border(5.6, 1.8)} />
      <path d={shapes.avenues} stroke="#fff" strokeWidth={border(3.4, 0)} />
      <path d={shapes.highways} stroke="#fff" strokeWidth={border(5.6, 0)} />
    </MapLayer>
  );
}
