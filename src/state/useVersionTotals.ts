import { useEffect, useState } from 'react';
import { indexById } from '../domain/collections';
import { expandParts } from '../domain/partialLoad';
import { listUnassigned } from '../domain/plan';
import { calculateTotals, summarizeRoute } from '../domain/summary';
import type { Planning, PlanVersion, Settings } from '../domain/types';
import { routingService } from '../services';
import { useOperation } from './OperationProvider';
import { getRoutePoints } from './planner';

export type VersionTotals = ReturnType<typeof calculateTotals> & { unassigned: number };

export async function calculateVersionTotals(
  { plan, routes, snapshot: { depot, orders, vehicles } }: PlanVersion,
  settings: Settings,
): Promise<VersionTotals> {
  const expanded = expandParts(orders, plan);
  const ordersById = indexById(expanded);
  const vehiclesById = indexById(vehicles);
  const summaries = await Promise.all(
    routes.map(async (route) => {
      const { vehicleId, orderIds } = plan.routes[route.id];
      const stops = orderIds.map((id) => ordersById[id]);
      const path = await routingService.getPath(getRoutePoints(depot, stops, settings.returnsToDepot));
      return summarizeRoute(route, vehiclesById[vehicleId], stops, path, settings);
    }),
  );
  return { ...calculateTotals(summaries), unassigned: listUnassigned(plan, expanded).length };
}

/** Totals of every version of a planning, in the same order as the versions. */
export function useVersionTotals(planning: Planning) {
  const { settings } = useOperation();
  const [totals, setTotals] = useState<VersionTotals[]>([]);

  useEffect(() => {
    let isCurrent = true;
    Promise.all(planning.versions.map((version) => calculateVersionTotals(version, settings))).then((calculated) => {
      if (isCurrent) setTotals(calculated);
    });
    return () => {
      isCurrent = false;
    };
  }, [planning, settings]);

  return totals;
}
