import { findRouteOfOrder, moveOrder, removeOrder } from './plan';
import type { Order, Plan } from './types';

/** What is under the pointer. `routeId: null` is the "Unassigned" group. */
export type DropTarget = { kind: 'stop'; orderId: string } | { kind: 'route'; routeId: string | null };

function dropOnStop(plan: Plan, orderId: string, targetOrderId: string) {
  if (targetOrderId === orderId) return plan;
  const routeId = findRouteOfOrder(plan, targetOrderId);
  if (!routeId) return removeOrder(plan, orderId);
  return moveOrder(plan, orderId, routeId, plan.routes[routeId].orderIds.indexOf(targetOrderId));
}

/** On its own route header it becomes the first stop; on another one, the last. */
function dropOnRoute(plan: Plan, orderId: string, routeId: string | null) {
  if (!routeId) return removeOrder(plan, orderId);
  const isSameRoute = findRouteOfOrder(plan, orderId) === routeId;
  return moveOrder(plan, orderId, routeId, isSameRoute ? 0 : plan.routes[routeId].orderIds.length);
}

export const dropOrder = (plan: Plan, orderId: string, target: DropTarget) =>
  target.kind === 'stop'
    ? dropOnStop(plan, orderId, target.orderId)
    : dropOnRoute(plan, orderId, target.routeId);

const getStopNumber = (plan: Plan, routeId: string, orderId: string) =>
  plan.routes[routeId].orderIds.indexOf(orderId) + 1;

/** Toast text, or null when the order ended up where it started. */
export function describeMove(before: Plan, after: Plan, { id, customer }: Order) {
  const origin = findRouteOfOrder(before, id);
  const destination = findRouteOfOrder(after, id);
  if (!destination) return origin && `${customer} saiu da ${origin}`;

  const newNumber = getStopNumber(after, destination, id);
  if (origin !== destination) return `${customer}: ${origin ?? 'não alocado'} → ${destination}, parada ${newNumber}`;

  const oldNumber = getStopNumber(before, destination, id);
  return oldNumber === newNumber ? null : `${customer}: parada ${oldNumber} → ${newNumber}`;
}
