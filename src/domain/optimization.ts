import { insertAt, moveItem, sumBy } from './collections';
import { calculateArrivals, isLate } from './summary';
import type { Order, Settings } from './types';

/** Each late delivery "costs" 60 km, so it only happens when there is no other way. */
const LATE_PENALTY_KM = 60;
const MINIMUM_GAIN_KM = 1e-6;

/** Km matrix: row and column 0 are the depot; orders[i] sits at index i + 1. */
export type RoutingProblem = { orders: Order[]; matrix: number[][]; settings: Settings };

/** Visiting order, as indexes of `orders`. */
type Sequence = number[];

function getLegsKm(sequence: Sequence, { matrix, settings }: RoutingProblem) {
  const points = [0, ...sequence.map((index) => index + 1)];
  if (settings.returnsToDepot && sequence.length) points.push(0);
  return points.slice(1).map((point, index) => matrix[points[index]][point]);
}

export const getSequenceKm = (sequence: Sequence, problem: RoutingProblem) =>
  sumBy(getLegsKm(sequence, problem), (km) => km);

function countLateOrders(sequence: Sequence, problem: RoutingProblem) {
  const orders = sequence.map((index) => problem.orders[index]);
  const arrivals = calculateArrivals(orders, getLegsKm(sequence, problem), problem.settings);
  return orders.filter((order, index) => isLate(order, arrivals[index])).length;
}

const getCost = (sequence: Sequence, problem: RoutingProblem) =>
  getSequenceKm(sequence, problem) + countLateOrders(sequence, problem) * LATE_PENALTY_KM;

const reverseSegment = (sequence: Sequence, from: number, to: number) => [
  ...sequence.slice(0, from),
  ...sequence.slice(from, to + 1).toReversed(),
  ...sequence.slice(to + 1),
];

/** A neighbor moves one stop (relocation) or reverses a segment (2-opt). */
function listNeighbors(sequence: Sequence) {
  const neighbors: Sequence[] = [];
  for (let from = 0; from < sequence.length; from++) {
    for (let to = 0; to < sequence.length; to++) {
      if (from !== to) neighbors.push(moveItem(sequence, from, to));
      if (from < to) neighbors.push(reverseSegment(sequence, from, to));
    }
  }
  return neighbors;
}

function pickCheapest(sequences: Sequence[], problem: RoutingProblem) {
  const candidates = sequences.map((sequence) => ({ sequence, cost: getCost(sequence, problem) }));
  return candidates.reduce((best, candidate) => (candidate.cost < best.cost ? candidate : best));
}

/**
 * Local search: moves to the best neighbor until none is better.
 * It is a heuristic: it finds a good sequence, not always the best possible one.
 */
export function optimizeSequence(problem: RoutingProblem): Sequence {
  let current = pickCheapest([problem.orders.map((_, index) => index)], problem);
  while (current.sequence.length > 1) {
    const neighbor = pickCheapest(listNeighbors(current.sequence), problem);
    if (neighbor.cost >= current.cost - MINIMUM_GAIN_KM) break;
    current = neighbor;
  }
  return current.sequence;
}

/** The new order is the last one in `problem.orders`. Returns where it adds the least cost. */
export function findBestPosition(problem: RoutingProblem) {
  const newIndex = problem.orders.length - 1;
  const existing = problem.orders.slice(0, newIndex).map((_, index) => index);
  const options = problem.orders.map((_, position) => insertAt(existing, position, newIndex));
  return pickCheapest(options, problem).sequence.indexOf(newIndex);
}
