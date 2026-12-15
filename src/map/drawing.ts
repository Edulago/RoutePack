import type { Leg, RouteSummary } from '../domain/types';
import { getDistance, project, type Point } from '../streetMap/projection';

const ARROW_SPACING_PX = 110;
const ARROW_SIZE_PX = 3.2;

const projectLegs = (legs: Leg[]) => legs.flatMap((leg) => leg.line.map(project));

/** Splits the path into deliveries (solid line) and the return to the depot (dashed). */
export function splitPath({ path, orders }: RouteSummary) {
  return {
    outbound: projectLegs(path.legs.slice(0, orders.length)),
    inbound: projectLegs(path.legs.slice(orders.length)),
  };
}

export const toSvgPath = (points: Point[]) =>
  points.length ? `M${points.map(({ x, y }) => `${x} ${y}`).join('L')}` : '';

function drawArrow(tip: Point, direction: Point, size: number) {
  const back = { x: tip.x - direction.x * size, y: tip.y - direction.y * size };
  const side = { x: -direction.y * size, y: direction.x * size };
  return toSvgPath([{ x: back.x + side.x, y: back.y + side.y }, tip, { x: back.x - side.x, y: back.y - side.y }]);
}

/** Small arrows along the line, at a fixed distance on the screen. */
export function drawArrows(points: Point[], scale: number) {
  const spacing = ARROW_SPACING_PX / scale;
  const size = ARROW_SIZE_PX / scale;
  const arrows: string[] = [];
  let untilNext = spacing / 2;

  points.slice(1).forEach((end, index) => {
    const start = points[index];
    const length = getDistance(start, end);
    const direction = { x: (end.x - start.x) / length, y: (end.y - start.y) / length };
    for (; untilNext <= length; untilNext += spacing) {
      const tip = { x: start.x + direction.x * untilNext, y: start.y + direction.y * untilNext };
      arrows.push(drawArrow(tip, direction, size));
    }
    untilNext -= length;
  });
  return arrows.join('');
}
