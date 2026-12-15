import type { Coordinate } from '../domain/types';
import { memoize } from './memoize';
import { neighbors, nodes, type Neighbor, type RoadClass } from './network';
import { PriorityQueue } from './priorityQueue';
import { getDistance, project, UNITS_PER_KM, type Point } from './projection';

/** Avenues and highways "cost" less, so paths prefer bigger roads. */
const COST_FACTOR: Record<RoadClass, number> = { 0: 1, 1: 0.66, 2: 0.48 };
const TURN_PENALTY = 14;
const NO_PREVIOUS = -1;

type StreetPath = { km: number; points: Point[] };

/** 0 to go straight, 14 for a 90-degree turn, 28 for a U-turn. Avoids zigzag paths. */
function getTurnCost(a: Point, b: Point, c: Point) {
  const dotProduct = (b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y);
  const cosine = dotProduct / (getDistance(a, b) * getDistance(b, c) || 1);
  return (1 - cosine) * TURN_PENALTY;
}

function getStepCost(previous: number, current: number, next: Neighbor) {
  const travelCost = next.length * COST_FACTOR[next.roadClass];
  if (previous === NO_PREVIOUS) return travelCost;
  return travelCost + getTurnCost(nodes[previous], nodes[current], nodes[next.node]);
}

/** Dijkstra: for each node, stores the node that reaches it at the lowest cost. */
function calculatePreviousNodes(origin: number) {
  const costs = new Float64Array(nodes.length).fill(Infinity);
  const previousNodes = new Int32Array(nodes.length).fill(NO_PREVIOUS);
  const queue = new PriorityQueue();
  costs[origin] = 0;
  queue.push({ node: origin, cost: 0 });

  while (!queue.isEmpty) {
    const current = queue.popCheapest();
    if (current.cost > costs[current.node]) continue;

    for (const next of neighbors[current.node]) {
      const cost = current.cost + getStepCost(previousNodes[current.node], current.node, next);
      if (cost >= costs[next.node]) continue;
      costs[next.node] = cost;
      previousNodes[next.node] = current.node;
      queue.push({ node: next.node, cost });
    }
  }
  return previousNodes;
}

function searchNearestNode(coordinate: Coordinate) {
  const point = project(coordinate);
  const distances = nodes.map((node) => getDistance(node, point));
  return distances.reduce((nearest, distance, index) => (distance < distances[nearest] ? index : nearest), 0);
}

const getPreviousNodes = memoize(calculatePreviousNodes, String);
const findNearestNode = memoize(searchNearestNode, ({ lon, lat }) => `${lon},${lat}`);

function rebuildPath([origin, destination]: [number, number]): StreetPath {
  const previousNodes = getPreviousNodes(origin);
  const points: Point[] = [];
  let units = 0;
  for (let node = destination; node !== NO_PREVIOUS; node = previousNodes[node]) {
    if (points.length) units += getDistance(nodes[node], points[points.length - 1]);
    points.push(nodes[node]);
  }
  return { km: units / UNITS_PER_KM, points: points.toReversed() };
}

const getPathBetweenNodes = memoize(rebuildPath, (pair) => pair.join('-'));

export const findPath = (from: Coordinate, to: Coordinate) =>
  getPathBetweenNodes([findNearestNode(from), findNearestNode(to)]);
