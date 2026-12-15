import { sumBy } from '../../domain/collections';
import type { Coordinate, Leg } from '../../domain/types';
import { findPath } from '../../streetMap/pathfinding';
import { unproject } from '../../streetMap/projection';
import type { RoutingService } from '../contracts';

/** The line starts and ends at the address, not at the nearest corner. */
function buildLeg(from: Coordinate, to: Coordinate): Leg {
  const { km, points } = findPath(from, to);
  return { km, line: [from, ...points.map(unproject), to] };
}

/** Uses the local street network. Answers with no delay to keep dragging immediate. */
export const routingMock: RoutingService = {
  async getPath(points) {
    const legs = points.slice(1).map((point, index) => buildLeg(points[index], point));
    return { km: sumBy(legs, (leg) => leg.km), legs };
  },

  async getMatrix(points) {
    return points.map((from) => points.map((to) => findPath(from, to).km));
  },
};
