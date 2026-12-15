import { BOUNDS } from '../streetMap/network';
import type { Point } from '../streetMap/projection';

export type Size = { width: number; height: number };

/** Screen position = map position × scale + offset. */
export type Viewport = { x: number; y: number; scale: number };

const MAX_SCALE = 5;
const MAX_FIT_SCALE = 2.2;
const FIT_PADDING = { x: 130, y: 150 };
const MINIMUM_AREA = 60;
const VISIBLE_MARGIN = 50;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const getCenter = ({ width, height }: Size): Point => ({ x: width / 2, y: height / 2 });

/** The smallest scale that still covers the whole screen with the map. */
const getMinScale = ({ width, height }: Size) =>
  Math.max(width / (BOUNDS.right - BOUNDS.left), height / (BOUNDS.bottom - BOUNDS.top));

export const toScreen = (point: Point, { x, y, scale }: Viewport): Point => ({
  x: point.x * scale + x,
  y: point.y * scale + y,
});

/** Never lets the view leave the map, so no empty area shows up. */
export const keepInside = ({ x, y, scale }: Viewport, { width, height }: Size): Viewport => ({
  scale,
  x: clamp(x, width - BOUNDS.right * scale, -BOUNDS.left * scale),
  y: clamp(y, height - BOUNDS.bottom * scale, -BOUNDS.top * scale),
});

/** The point under `anchor` stays in the same place on the screen. */
export function zoomBy(viewport: Viewport, factor: number, size: Size, anchor = getCenter(size)) {
  const scale = clamp(viewport.scale * factor, getMinScale(size), MAX_SCALE);
  const ratio = scale / viewport.scale;
  const x = anchor.x - (anchor.x - viewport.x) * ratio;
  const y = anchor.y - (anchor.y - viewport.y) * ratio;
  return keepInside({ x, y, scale }, size);
}

export function centerOn(point: Point, scale: number, size: Size) {
  const center = getCenter(size);
  return keepInside({ scale, x: center.x - point.x * scale, y: center.y - point.y * scale }, size);
}

export function fitPoints(points: Point[], size: Size) {
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const idealScale = Math.min(
    (size.width - FIT_PADDING.x) / Math.max(MINIMUM_AREA, right - left),
    (size.height - FIT_PADDING.y) / Math.max(MINIMUM_AREA, bottom - top),
  );
  const scale = clamp(idealScale, getMinScale(size), MAX_FIT_SCALE);
  return centerOn({ x: (left + right) / 2, y: (top + bottom) / 2 }, scale, size);
}

export function isVisible(point: Point, viewport: Viewport, { width, height }: Size) {
  const { x, y } = toScreen(point, viewport);
  return x > VISIBLE_MARGIN && y > VISIBLE_MARGIN && x < width - VISIBLE_MARGIN && y < height - VISIBLE_MARGIN;
}
