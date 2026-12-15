import type { Dispatch } from 'react';
import { sumBy } from '../domain/collections';
import { formatKmDifference, pluralize } from '../domain/format';
import {
  applySequence,
  assignVehicle,
  findRouteOfOrder,
  findRouteOfVehicle,
  listChangedRoutes,
  moveOrder,
  removeOrder,
} from '../domain/plan';
import type { Order, Plan, RouteSummary, Settings } from '../domain/types';
import { operationService } from '../services';
import type { Action, State } from './operationReducer';
import { findInsertPosition, optimizeOrders } from './planner';

/** Everything the user can do. Pages call these functions and never see the reducer. */
export function useActions(state: State, dispatch: Dispatch<Action>, ordersById: Record<string, Order>) {
  const { plan, savedPlan, settings, operation, date, toast } = state;

  const changePlan = (newPlan: Plan, message?: string) =>
    dispatch({ type: 'planChanged', basedOn: plan, plan: newPlan, message });

  const showToast = (text: string, previousPlan?: Plan) =>
    dispatch({ type: 'toastChanged', toast: { text, previousPlan } });

  const closeToast = () => dispatch({ type: 'toastChanged', toast: null });

  const selectOrder = (orderId: string | null) =>
    dispatch({ type: 'orderSelected', orderId, routeId: orderId && findRouteOfOrder(plan, orderId) });

  function unassignOrder(orderId: string) {
    changePlan(removeOrder(plan, orderId), `${ordersById[orderId].customer} voltou para não alocados`);
    selectOrder(null);
  }

  /** Inserts the order where it adds the least distance. */
  async function assignOrder(orderId: string, routeId: string) {
    const order = ordersById[orderId];
    if (order.onHold || !operation) return;
    const routeOrders = removeOrder(plan, orderId)[routeId].orderIds.map((id) => ordersById[id]);
    const position = await findInsertPosition(operation.depot, routeOrders, order, settings);
    changePlan(
      moveOrder(plan, orderId, routeId, position),
      `${order.customer} entrou na ${routeId} como parada ${position + 1}`,
    );
    dispatch({ type: 'orderSelected', orderId, routeId });
  }

  function moveStop(orderId: string, offset: number) {
    const routeId = findRouteOfOrder(plan, orderId);
    if (!routeId) return;
    const { orderIds } = plan[routeId];
    const newIndex = orderIds.indexOf(orderId) + offset;
    if (newIndex < 0 || newIndex >= orderIds.length) return;
    changePlan(moveOrder(plan, orderId, routeId, newIndex));
  }

  async function optimizeRoutes(summaries: RouteSummary[]) {
    if (!operation) return;
    const optimized = await Promise.all(
      summaries.map(({ orders }) => optimizeOrders(operation.depot, orders, settings)),
    );
    const newPlan = summaries.reduce(
      (partial, { route }, index) => applySequence(partial, route.id, optimized[index].orderIds),
      plan,
    );
    const changedCount = listChangedRoutes(plan, newPlan).length;
    if (!changedCount) return showToast('Nenhuma sequência melhor encontrada');

    const difference = sumBy(optimized, ({ km }) => km) - sumBy(summaries, ({ path }) => path.km);
    changePlan(newPlan, `Sequência atualizada em ${pluralize(changedCount, 'rota')}: ${formatKmDifference(difference)}`);
  }

  function changeVehicle(routeId: string, vehicleId: string) {
    const otherRouteId = findRouteOfVehicle(plan, vehicleId);
    if (otherRouteId === routeId) return;
    const message = otherRouteId ? `Veículo trocado com a ${otherRouteId}` : `Veículo da ${routeId} alterado`;
    changePlan(assignVehicle(plan, routeId, vehicleId), message);
  }

  async function save() {
    await operationService.save(date, plan);
    dispatch({ type: 'planSaved', plan });
    showToast('Alterações salvas');
  }

  const discard = () => changePlan(savedPlan, 'Alterações descartadas');

  function undo() {
    if (toast?.previousPlan) changePlan(toast.previousPlan);
  }

  return {
    changePlan,
    showToast,
    closeToast,
    selectOrder,
    assignOrder,
    unassignOrder,
    moveStop,
    optimizeRoutes,
    changeVehicle,
    save,
    discard,
    undo,
    openRoute: (routeId: string) => dispatch({ type: 'routeOpened', routeId }),
    toggleRoute: (routeId: string) => dispatch({ type: 'routeToggled', routeId }),
    focusRoute: (routeId: string | null) => dispatch({ type: 'routeFocused', routeId }),
    changeDate: (newDate: string) => dispatch({ type: 'dateChanged', date: newDate }),
    changeSettings: (change: Partial<Settings>) => dispatch({ type: 'settingsChanged', settings: change }),
  };
}
