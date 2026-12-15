import { useMemo } from 'react';
import { indexById } from '../domain/collections';
import { summarizeRoute } from '../domain/summary';
import type { Order, Plan, RouteSummary, Settings } from '../domain/types';
import type { Operation } from '../services/contracts';
import { EMPTY_PATH, useRoutePaths } from './useRoutePaths';

const NO_SUMMARIES: RouteSummary[] = [];

/** Turns a plan into everything the pages show: km, arrival times, occupancy and load level. */
export function useSummaries(
  operation: Operation | null,
  ordersById: Record<string, Order>,
  plan: Plan,
  settings: Settings,
) {
  const paths = useRoutePaths(plan, ordersById, operation?.depot, settings.returnsToDepot);

  return useMemo(() => {
    if (!operation) return NO_SUMMARIES;
    const vehiclesById = indexById(operation.vehicles);
    return operation.routes.map((route) => {
      const { vehicleId, orderIds } = plan[route.id];
      const orders = orderIds.map((id) => ordersById[id]);
      return summarizeRoute(route, vehiclesById[vehicleId], orders, paths[route.id] ?? EMPTY_PATH, settings);
    });
  }, [operation, ordersById, plan, paths, settings]);
}
