import { expect, it } from 'vitest';
import { BOUNDS } from '../streetMap/network';
import { centerOn, fitPoints, isVisible, toScreen, zoomBy, type Viewport } from './viewport';

const size = { width: 1000, height: 800 };

function expectMapToCoverScreen(viewport: Viewport) {
  const topLeft = toScreen({ x: BOUNDS.left, y: BOUNDS.top }, viewport);
  const bottomRight = toScreen({ x: BOUNDS.right, y: BOUNDS.bottom }, viewport);
  expect(topLeft.x).toBeLessThanOrEqual(0.001);
  expect(topLeft.y).toBeLessThanOrEqual(0.001);
  expect(bottomRight.x).toBeGreaterThanOrEqual(size.width - 0.001);
  expect(bottomRight.y).toBeGreaterThanOrEqual(size.height - 0.001);
}

it('never shows an empty area, even at the corner or at the smallest zoom', () => {
  const corner = centerOn({ x: BOUNDS.left, y: BOUNDS.top }, 1, size);
  expectMapToCoverScreen(corner);
  expectMapToCoverScreen(zoomBy(corner, 0.001, size));
});

it('keeps the anchor point in place while zooming', () => {
  const before = centerOn({ x: 0, y: 0 }, 1, size);
  const after = zoomBy(before, 2, size);
  expect(toScreen({ x: 0, y: 0 }, after)).toEqual({ x: 500, y: 400 });
});

it('fits every point on the screen', () => {
  const points = [{ x: -500, y: -300 }, { x: 400, y: 600 }];
  const viewport = fitPoints(points, size);
  expect(points.every((point) => isVisible(point, viewport, size))).toBe(true);
});
