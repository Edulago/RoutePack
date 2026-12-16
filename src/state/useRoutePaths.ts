import { useLayoutEffect, useRef, useState } from 'react';
import type { Depot, Order, Plan, RoutePath } from '../domain/types';
import { routingService } from '../services';
import { getRoutePoints } from './planner';

export const EMPTY_PATH: RoutePath = { km: 0, legs: [] };

/**
 * Keeps the path of each route in sync with the plan.
 * Only changed routes are recalculated. If the sequence changed again before
 * the answer arrived, the late answer is dropped (avoids a race condition).
 */
export function useRoutePaths(
  plan: Plan,
  ordersById: Record<string, Order>,
  depot: Depot | undefined,
  returnsToDepot: boolean,
) {
  const [paths, setPaths] = useState<Record<string, RoutePath>>({});
  const requestedKeys = useRef<Record<string, string>>({});

  // useLayoutEffect: the new path shows up in the same frame as the new list.
  useLayoutEffect(() => {
    if (!depot) return;

    async function updatePath(routeId: string, orderIds: string[]) {
      const points = getRoutePoints(
        depot!,
        orderIds.map((id) => ordersById[id]),
        returnsToDepot,
      );
      // The same order may have another address in another version, so the key is made of places.
      const key = points.map(({ lon, lat }) => `${lon},${lat}`).join(' ');
      if (requestedKeys.current[routeId] === key) return;
      requestedKeys.current[routeId] = key;

      const path = await routingService.getPath(points);
      if (requestedKeys.current[routeId] !== key) return;
      setPaths((current) => ({ ...current, [routeId]: path }));
    }

    Object.entries(plan.routes).forEach(([routeId, { orderIds }]) => updatePath(routeId, orderIds));
  }, [plan, ordersById, depot, returnsToDepot]);

  return paths;
}
