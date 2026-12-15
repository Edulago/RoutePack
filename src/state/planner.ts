import { findBestPosition, getSequenceKm, optimizeSequence, type RoutingProblem } from '../domain/optimization';
import type { Coordinate, Depot, Order, Settings } from '../domain/types';
import { routingService } from '../services';

// Connects the routing service (async) to the pure calculations in the domain.

export function getRoutePoints(depot: Depot, orders: Order[], returnsToDepot: boolean): Coordinate[] {
  if (!orders.length) return [];
  return returnsToDepot ? [depot, ...orders, depot] : [depot, ...orders];
}

async function buildProblem(depot: Depot, orders: Order[], settings: Settings): Promise<RoutingProblem> {
  const matrix = await routingService.getMatrix([depot, ...orders]);
  return { orders, matrix, settings };
}

export async function optimizeOrders(depot: Depot, orders: Order[], settings: Settings) {
  const problem = await buildProblem(depot, orders, settings);
  const sequence = optimizeSequence(problem);
  return {
    orderIds: sequence.map((index) => orders[index].id),
    km: getSequenceKm(sequence, problem),
  };
}

export async function findInsertPosition(depot: Depot, orders: Order[], newOrder: Order, settings: Settings) {
  return findBestPosition(await buildProblem(depot, [...orders, newOrder], settings));
}
