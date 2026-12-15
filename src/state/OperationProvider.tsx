import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react';
import { indexById } from '../domain/collections';
import { listChangedRoutes, listUnassigned } from '../domain/plan';
import type { Order, Vehicle } from '../domain/types';
import { INITIAL_DATE, operationService } from '../services';
import { createState, operationReducer } from './operationReducer';
import { useActions } from './useActions';
import { useSummaries } from './useSummaries';

const NO_ORDERS: Order[] = [];
const NO_VEHICLES: Vehicle[] = [];

function useOperationValue() {
  const [state, dispatch] = useReducer(operationReducer, INITIAL_DATE, createState);
  const { date, operation, plan, savedPlan, settings } = state;

  useEffect(() => {
    let isCurrent = true;
    operationService.load(date).then((loaded) => {
      if (isCurrent) dispatch({ type: 'operationLoaded', operation: loaded });
    });
    return () => {
      isCurrent = false;
    };
  }, [date]);

  const orders = operation?.orders ?? NO_ORDERS;
  const ordersById = useMemo(() => indexById(orders), [orders]);
  const summaries = useSummaries(operation, ordersById, plan, settings);
  const savedSummaries = useSummaries(operation, ordersById, savedPlan, settings);
  const actions = useActions(state, dispatch, ordersById);

  return {
    ...state,
    ...actions,
    isLoading: !operation,
    depot: operation?.depot,
    vehicles: operation?.vehicles ?? NO_VEHICLES,
    orders,
    ordersById,
    summaries,
    savedSummaries,
    changedRouteIds: listChangedRoutes(savedPlan, plan),
    unassignedOrders: listUnassigned(plan, orders),
  };
}

const OperationContext = createContext<ReturnType<typeof useOperationValue> | null>(null);

export function OperationProvider({ children }: { children: ReactNode }) {
  return <OperationContext value={useOperationValue()}>{children}</OperationContext>;
}

export function useOperation() {
  const value = useContext(OperationContext);
  if (!value) throw new Error('useOperation must be used inside OperationProvider');
  return value;
}
