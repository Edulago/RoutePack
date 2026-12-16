import type { Dispatch } from 'react';
import { sumBy } from '../domain/collections';
import { formatKmDifference, pluralize } from '../domain/format';
import type { ImportProblem } from '../domain/orderImport';
import { mergeUnassignedParts, setLoad } from '../domain/partialLoad';
import {
  applySequence,
  assignVehicle,
  findRouteOfOrder,
  findRouteOfVehicle,
  listChangedRoutes,
  moveOrder,
  removeOrder,
} from '../domain/plan';
import type { Order, Plan, Planning, Quantities, RouteSummary, Settings } from '../domain/types';
import { operationService } from '../services';
import type {
  Catalog,
  DepotDraft,
  OrderDraft,
  PackageDraft,
  PlanningDraft,
  ProductDraft,
  VehicleDraft,
} from '../services/contracts';
import type { Action, State } from './operationReducer';
import { findInsertPosition, optimizeOrders } from './planner';

/** Everything the user can do. Pages call these functions and never see the reducer. */
export function useActions(
  state: State,
  dispatch: Dispatch<Action>,
  ordersById: Record<string, Order>,
  versionOrders: Order[],
  planning: Planning | undefined,
) {
  const { plan, savedPlan, settings, catalog, versionNumber, toast } = state;
  const depot = planning?.versions[versionNumber - 1]?.snapshot.depot;

  const changePlan = (newPlan: Plan, message?: string) =>
    dispatch({ type: 'planChanged', basedOn: plan, plan: newPlan, message });

  const showToast = (text: string, previousPlan?: Plan) =>
    dispatch({ type: 'toastChanged', toast: { text, previousPlan } });

  const closeToast = () => dispatch({ type: 'toastChanged', toast: null });

  const selectOrder = (orderId: string | null) =>
    dispatch({ type: 'orderSelected', orderId, routeId: orderId && findRouteOfOrder(plan, orderId) });

  function unassignOrder(orderId: string) {
    changePlan(
      mergeUnassignedParts(removeOrder(plan, orderId)),
      `${ordersById[orderId].customer} voltou para não alocados`,
    );
    selectOrder(null);
  }

  const findWholeOrder = (orderId: string) =>
    versionOrders.find(({ orderNumber }) => orderNumber === ordersById[orderId].orderNumber)!;

  /** Inserts the order where it adds the least distance. With `quantities` only that part goes. */
  async function assignOrder(orderId: string, routeId: string, quantities?: Quantities) {
    const order = ordersById[orderId];
    if (!order || !depot) return;
    const routeOrders = removeOrder(plan, orderId).routes[routeId].orderIds.map((id) => ordersById[id]);
    const position = await findInsertPosition(depot, routeOrders, order, settings);
    const moved = moveOrder(plan, orderId, routeId, position);
    changePlan(
      quantities ? setLoad(moved, findWholeOrder(orderId), orderId, quantities) : moved,
      `${order.customer} entrou na ${routeId} como parada ${position + 1}`,
    );
    dispatch({ type: 'orderSelected', orderId, routeId });
  }

  function moveStop(orderId: string, offset: number) {
    const routeId = findRouteOfOrder(plan, orderId);
    if (!routeId) return;
    const { orderIds } = plan.routes[routeId];
    const newIndex = orderIds.indexOf(orderId) + offset;
    if (newIndex < 0 || newIndex >= orderIds.length) return;
    changePlan(moveOrder(plan, orderId, routeId, newIndex));
  }

  async function optimizeRoutes(summaries: RouteSummary[]) {
    if (!depot) return;
    const optimized = await Promise.all(summaries.map(({ orders }) => optimizeOrders(depot, orders, settings)));
    const newPlan = summaries.reduce(
      (partial, { route }, index) => applySequence(partial, route.id, optimized[index].orderIds),
      plan,
    );
    const changedCount = listChangedRoutes(plan, newPlan).length;
    if (!changedCount) return showToast('Nenhuma sequência melhor encontrada');

    const difference = sumBy(optimized, ({ km }) => km) - sumBy(summaries, ({ path }) => path.km);
    changePlan(
      newPlan,
      `Sequência atualizada em ${pluralize(changedCount, 'rota')}: ${formatKmDifference(difference)}`,
    );
  }

  function changeVehicle(routeId: string, vehicleId: string) {
    const otherRouteId = findRouteOfVehicle(plan, vehicleId);
    if (otherRouteId === routeId) return;
    const message = otherRouteId ? `Veículo trocado com a ${otherRouteId}` : `Veículo da ${routeId} alterado`;
    changePlan(assignVehicle(plan, routeId, vehicleId), message);
  }

  /** Changes how many packages of an order its vehicle carries. The balance goes back to unassigned. */
  const changeLoad = (orderId: string, quantities: Quantities) =>
    changePlan(
      setLoad(plan, findWholeOrder(orderId), orderId, quantities),
      `Carga de ${ordersById[orderId].customer} alterada`,
    );

  async function save() {
    if (!planning) return;
    const changed = await operationService.saveVersion(planning.id, versionNumber, plan);
    dispatch({ type: 'planSaved', planning: changed, plan });
    showToast(`Alterações salvas na versão ${changed.versions.length}`);
  }

  async function approveVersion(planningId: string, number: number) {
    const changed = await operationService.approveVersion(planningId, number);
    dispatch({ type: 'versionApproved', planning: changed });
    showToast(`Versão ${number} aprovada`);
  }

  /** Creates a version with new routes and opens it. */
  async function optimizePlanning(planningId: string) {
    const changed = await operationService.optimize(planningId, settings);
    dispatch({ type: 'planningChanged', planning: changed });
    showToast(
      `Versão ${changed.versions.length} criada com ${pluralize(changed.versions.at(-1)!.routes.length, 'rota')}`,
    );
  }

  async function savePlanning(planningId: string | null, draft: PlanningDraft) {
    const saved = await operationService.savePlanning(planningId, draft);
    dispatch({ type: 'planningChanged', planning: saved });
    // The planning is already saved: failing here would make the user create it twice.
    await optimizePlanning(saved.id).catch((error: Error) => showToast(error.message));
  }

  const changeCatalog = (change: Partial<Catalog>) => dispatch({ type: 'catalogChanged', change });

  /** Replaces the item with the same id, or adds it at the end. */
  function store(key: 'products' | 'orders' | 'vehicles', saved: { id: string }, message: string) {
    const items: { id: string }[] = catalog?.[key] ?? [];
    const isNew = !items.some(({ id }) => id === saved.id);
    changeCatalog({ [key]: isNew ? [...items, saved] : items.map((item) => (item.id === saved.id ? saved : item)) });
    showToast(message);
  }

  async function createOrder(draft: OrderDraft) {
    store('orders', await operationService.createOrder(draft), `Pedido ${draft.orderNumber} criado`);
  }

  async function updateOrder(draft: OrderDraft) {
    store('orders', await operationService.updateOrder(draft), `Pedido ${draft.orderNumber} alterado`);
  }

  async function cancelOrder(orderNumber: string) {
    store('orders', await operationService.cancelOrder(orderNumber), `Pedido ${orderNumber} cancelado`);
  }

  /** Creates what is valid. Returns the orders that were refused, with the reason. */
  async function importOrders(drafts: OrderDraft[]) {
    const created: Order[] = [];
    const problems: ImportProblem[] = [];
    for (const draft of drafts) {
      try {
        created.push(await operationService.createOrder(draft));
      } catch (error) {
        problems.push({ order: draft.orderNumber, message: (error as Error).message });
      }
    }
    if (created.length) {
      changeCatalog({ orders: [...(catalog?.orders ?? []), ...created] });
      showToast(`Importação: ${pluralize(created.length, 'pedido')}`);
    }
    return { createdCount: created.length, problems };
  }

  async function createProduct(draft: ProductDraft) {
    store('products', await operationService.createProduct(draft), `${draft.name} cadastrado`);
  }

  async function updateProduct(productId: string, draft: { name: string; sku: string }) {
    store('products', await operationService.updateProduct(productId, draft), `${draft.name} alterado`);
  }

  async function savePackage(productId: string, packageId: string | null, draft: PackageDraft) {
    store('products', await operationService.savePackage(productId, packageId, draft), `${draft.name} salva`);
  }

  async function saveVehicle(vehicleId: string | null, draft: VehicleDraft) {
    store('vehicles', await operationService.saveVehicle(vehicleId, draft), `Veículo ${draft.code} salvo`);
  }

  async function updateDepot(draft: DepotDraft) {
    changeCatalog({ depot: await operationService.updateDepot(draft) });
    showToast('Depósito salvo. Vale para as próximas otimizações');
  }

  async function resetData() {
    dispatch({ type: 'catalogLoaded', catalog: await operationService.reset() });
    showToast('Dados de exemplo restaurados');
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
    changeLoad,
    save,
    approveVersion,
    optimizePlanning,
    savePlanning,
    createOrder,
    updateOrder,
    cancelOrder,
    findAddress: operationService.findAddress,
    importOrders,
    createProduct,
    updateProduct,
    savePackage,
    saveVehicle,
    updateDepot,
    resetData,
    discard,
    undo,
    openRoute: (routeId: string) => dispatch({ type: 'routeOpened', routeId }),
    toggleRoute: (routeId: string) => dispatch({ type: 'routeToggled', routeId }),
    focusRoute: (routeId: string | null) => dispatch({ type: 'routeFocused', routeId }),
    openVersion: (planningId: string, number: number) =>
      dispatch({ type: 'versionOpened', planningId, versionNumber: number }),
    changeSettings: (change: Partial<Settings>) => dispatch({ type: 'settingsChanged', settings: change }),
  };
}
