import { sumBy } from './collections';
import { getSequenceKm, optimizeSequence, type RoutingProblem } from './optimization';
import type { Coordinate, Order, Vehicle } from './types';

export type AllocationProblem = RoutingProblem & { depot: Coordinate; vehicles: Vehicle[] };
export type AllocatedRoute = { vehicle: Vehicle; orders: Order[] };

/** Orders are indexes of `problem.orders`. */
type Load = { vehicle: Vehicle; indexes: number[] };
type Candidate = { loads: Load[]; unassigned: number; cost: number };

const getAngle = (depot: Coordinate, { lon, lat }: Coordinate) => Math.atan2(lat - depot.lat, lon - depot.lon);

/** Fills one vehicle at a time, following the given order and skipping what does not fit. */
function fillVehicles(indexes: number[], vehicles: Vehicle[], { orders }: AllocationProblem): Load[] {
  let remaining = indexes;
  return vehicles.flatMap((vehicle) => {
    let { volumeCapacity: volume, weightCapacity: weight } = vehicle;
    const loaded = remaining.filter((index) => {
      const order = orders[index];
      if (order.volume > volume || order.weight > weight) return false;
      volume -= order.volume;
      weight -= order.weight;
      return true;
    });
    remaining = remaining.filter((index) => !loaded.includes(index));
    return loaded.length ? [{ vehicle, indexes: loaded }] : [];
  });
}

function evaluate(loads: Load[], problem: AllocationProblem): Candidate {
  return {
    loads,
    unassigned: problem.orders.length - sumBy(loads, ({ indexes }) => indexes.length),
    cost: sumBy(loads, ({ vehicle, indexes }) => getSequenceKm(indexes, problem) * vehicle.costPerKm),
  };
}

const isBetter = (a: Candidate, b: Candidate) =>
  a.unassigned === b.unassigned ? a.cost < b.cost : a.unassigned < b.unassigned;

/** Picks the orders at the given indexes and their rows and columns of the matrix. */
function selectOrders(indexes: number[], { orders, matrix, settings }: RoutingProblem): RoutingProblem {
  const positions = [0, ...indexes.map((index) => index + 1)];
  return {
    orders: indexes.map((index) => orders[index]),
    matrix: positions.map((row) => positions.map((column) => matrix[row][column])),
    settings,
  };
}

/**
 * Sweep heuristic: goes around the depot like a clock hand and fills the vehicles with neighboring orders.
 * Tries every starting point. Serving more orders always wins over a lower cost.
 * An order that fits in no vehicle stays out.
 */
export function allocateOrders(problem: AllocationProblem): AllocatedRoute[] {
  const { orders, vehicles, depot } = problem;
  if (!orders.length || !vehicles.length) return [];

  const sweep = orders.map((_, index) => index).toSorted((a, b) => getAngle(depot, orders[a]) - getAngle(depot, orders[b]));
  const vehicleOrders = [
    vehicles.toSorted((a, b) => b.weightCapacity - a.weightCapacity),
    vehicles.toSorted((a, b) => a.costPerKm / a.weightCapacity - b.costPerKm / b.weightCapacity),
  ];
  const candidates = sweep.flatMap((_, start) => {
    const indexes = [...sweep.slice(start), ...sweep.slice(0, start)];
    return vehicleOrders.map((ordered) => evaluate(fillVehicles(indexes, ordered, problem), problem));
  });
  const best = candidates.reduce((current, candidate) => (isBetter(candidate, current) ? candidate : current));

  return best.loads.map(({ vehicle, indexes }) => {
    const selected = selectOrders(indexes, problem);
    return { vehicle, orders: optimizeSequence(selected).map((index) => selected.orders[index]) };
  });
}
