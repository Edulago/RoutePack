import { useEffect, useState } from 'react';
import { useOperation } from './OperationProvider';
import { optimizeOrders } from './planner';

/** Km each route would have with the optimized sequence, keyed by route id. */
export function useOptimizedKm() {
  const { summaries, depot, settings } = useOperation();
  const [kmByRoute, setKmByRoute] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!depot) return;
    let isCurrent = true;

    async function calculate() {
      const optimized = await Promise.all(
        summaries.map(({ orders }) => optimizeOrders(depot!, orders, settings)),
      );
      if (!isCurrent) return;
      setKmByRoute(Object.fromEntries(summaries.map(({ route }, index) => [route.id, optimized[index].km])));
    }

    calculate();
    return () => {
      isCurrent = false;
    };
  }, [summaries, depot, settings]);

  return kmByRoute;
}
