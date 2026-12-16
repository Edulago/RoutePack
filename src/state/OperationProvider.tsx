import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react';
import { indexById } from '../domain/collections';
import { expandParts } from '../domain/partialLoad';
import { listChangedRoutes, listUnassigned } from '../domain/plan';
import type { Order, Planning, Product, Route, Vehicle } from '../domain/types';
import { operationService } from '../services';
import { INITIAL_STATE, operationReducer } from './operationReducer';
import { useActions } from './useActions';
import { useSummaries } from './useSummaries';

const NO_ORDERS: Order[] = [];
const NO_VEHICLES: Vehicle[] = [];
const NO_PRODUCTS: Product[] = [];
const NO_PLANNINGS: Planning[] = [];
const NO_ROUTES: Route[] = [];

function useOperationValue() {
  const [state, dispatch] = useReducer(operationReducer, INITIAL_STATE);
  const { catalog, planningId, versionNumber, plan, savedPlan, settings } = state;

  useEffect(() => {
    let isCurrent = true;
    operationService.load().then((loaded) => {
      if (isCurrent) dispatch({ type: 'catalogLoaded', catalog: loaded });
    });
    return () => {
      isCurrent = false;
    };
  }, []);

  const catalogOrders = catalog?.orders ?? NO_ORDERS;
  const plannings = catalog?.plannings ?? NO_PLANNINGS;
  const planning = plannings.find(({ id }) => id === planningId);
  const version = planning?.versions[versionNumber - 1];
  const snapshot = version?.snapshot;
  const routes = version?.routes ?? NO_ROUTES;

  // The plan is always read with the data of its version. The records may have changed since then.
  const versionOrders = snapshot?.orders ?? NO_ORDERS;
  const planningOrders = useMemo(() => expandParts(versionOrders, plan), [versionOrders, plan]);
  const ordersById = useMemo(() => indexById(planningOrders), [planningOrders]);
  // The saved plan may split the orders in another way, so it needs its own list.
  const savedOrdersById = useMemo(() => indexById(expandParts(versionOrders, savedPlan)), [versionOrders, savedPlan]);

  const summaries = useSummaries(snapshot, routes, ordersById, plan, settings);
  const savedSummaries = useSummaries(snapshot, routes, savedOrdersById, savedPlan, settings);

  const actions = useActions(state, dispatch, ordersById, versionOrders, planning);

  return {
    ...state,
    ...actions,
    isLoading: !catalog,
    /** Of the open version. The current one is in `catalog`. */
    depot: snapshot?.depot,
    products: catalog?.products ?? NO_PRODUCTS,
    plannings,
    planning,
    version,
    date: planning?.date ?? '',
    vehicles: catalog?.vehicles ?? NO_VEHICLES,
    /** The only ones the routes of this version may use. */
    candidateVehicles: snapshot?.vehicles ?? NO_VEHICLES,
    /** The records, with the last changes. */
    catalogOrders,
    /** Whole orders, as the open version knows them. */
    versionOrders,
    /** The same orders, with the split ones in parts. */
    planningOrders,
    ordersById,
    summaries,
    savedSummaries,
    changedRouteIds: listChangedRoutes(savedPlan, plan),
    unassignedOrders: listUnassigned(plan, planningOrders),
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
