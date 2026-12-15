import { districtLabels, highwayLabels, type MapLabel } from '../streetMap/network';
import type { Point } from '../streetMap/projection';
import { toScreen, type Size, type Viewport } from './viewport';

const OFFSETS_TO_TRY = [0, 22, -22, 34, -34];
const PIXELS_PER_LETTER = 3.4;
const LABEL_HALF_HEIGHT = 9;
const OBSTACLE_RADIUS = 14;
const SCREEN_MARGIN = 60;

type Obstacle = Point & { halfWidth: number; halfHeight: number };

const toObstacle = (marker: Point): Obstacle => ({
  ...marker,
  halfWidth: OBSTACLE_RADIUS,
  halfHeight: OBSTACLE_RADIUS,
});

const toLabelBox = (label: MapLabel, position: Point): Obstacle => ({
  ...position,
  halfWidth: label.text.length * PIXELS_PER_LETTER,
  halfHeight: LABEL_HALF_HEIGHT,
});

const overlaps = (a: Obstacle, b: Obstacle) =>
  Math.abs(a.x - b.x) < a.halfWidth + b.halfWidth && Math.abs(a.y - b.y) < a.halfHeight + b.halfHeight;

/** Moves a label up or down to escape markers and other labels; hides it if nothing works. */
function placeLabels(labels: MapLabel[], markers: Point[], viewport: Viewport) {
  const occupied = markers.map(toObstacle);
  return labels.flatMap((label) => {
    const { x, y } = toScreen(label.point, viewport);
    const boxes = OFFSETS_TO_TRY.map((offset) => toLabelBox(label, { x, y: y + offset }));
    const freeBox = boxes.find((box) => !occupied.some((other) => overlaps(box, other)));
    if (!freeBox) return [];
    occupied.push(freeBox);
    return [{ text: label.text, x: freeBox.x, y: freeBox.y }];
  });
}

const isOnScreen = ({ x, y }: Point, { width, height }: Size) =>
  x > -SCREEN_MARGIN && y > -SCREEN_MARGIN && x < width + SCREEN_MARGIN && y < height + SCREEN_MARGIN;

type PlacedLabel = Point & { text: string };

const Label = ({ label: { text, x, y }, className }: { label: PlacedLabel; className: string }) => (
  <span className={className} style={{ left: x, top: y }}>
    {text}
  </span>
);

type Props = { viewport: Viewport; size: Size; markers: Point[] };

export function MapLabels({ viewport, size, markers }: Props) {
  const districts = placeLabels(districtLabels, markers, viewport);
  const highways = highwayLabels.map((label) => ({ text: label.text, ...toScreen(label.point, viewport) }));

  return (
    <>
      {districts.filter((label) => isOnScreen(label, size)).map((label) => (
        <Label key={label.text} label={label} className="district-label" />
      ))}
      {highways.filter((label) => isOnScreen(label, size)).map((label) => (
        <Label key={`${label.text}-${label.x}`} label={label} className="highway-label" />
      ))}
    </>
  );
}
