import { useMemo } from 'react';
import { indexById } from '../domain/collections';
import { summarizeRoute } from '../domain/summary';
import type { Order, Plan, Route, RouteSummary, Settings, Snapshot } from '../domain/types';
import { EMPTY_PATH, useRoutePaths } from './useRoutePaths';

const NO_SUMMARIES: RouteSummary[] = [];

/** Turns a plan into everything the pages show: km, arrival times, cost, occupancy and load level. */
export function useSummaries(
  snapshot: Snapshot | undefined,
  routes: Route[],
  ordersById: Record<string, Order>,
  plan: Plan,
  settings: Settings,
) {
  const paths = useRoutePaths(plan, ordersById, snapshot?.depot, settings.returnsToDepot);

  return useMemo(() => {
    if (!snapshot) return NO_SUMMARIES;
    const vehiclesById = indexById(snapshot.vehicles);
    return routes.map((route) => {
      const { vehicleId, orderIds } = plan.routes[route.id];
      const orders = orderIds.map((id) => ordersById[id]);
      return summarizeRoute(route, vehiclesById[vehicleId], orders, paths[route.id] ?? EMPTY_PATH, settings);
    });
  }, [snapshot, routes, ordersById, plan, paths, settings]);
}
