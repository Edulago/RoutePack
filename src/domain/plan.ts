import { insertAt } from './collections';
import type { Order, Plan, PlannedRoute, Vehicle } from './types';

// Pure functions: they take a plan and return a new one, never changing the original.

export const findRouteOfOrder = (plan: Plan, orderId: string) =>
  Object.keys(plan).find((routeId) => plan[routeId].orderIds.includes(orderId)) ?? null;

export const findRouteOfVehicle = (plan: Plan, vehicleId: string) =>
  Object.keys(plan).find((routeId) => plan[routeId].vehicleId === vehicleId) ?? null;

const updateRoute = (plan: Plan, routeId: string, change: Partial<PlannedRoute>): Plan => ({
  ...plan,
  [routeId]: { ...plan[routeId], ...change },
});

export function removeOrder(plan: Plan, orderId: string): Plan {
  const routeId = findRouteOfOrder(plan, orderId);
  if (!routeId) return plan;
  return updateRoute(plan, routeId, { orderIds: plan[routeId].orderIds.filter((id) => id !== orderId) });
}

/** Removes before inserting, so an order is never in two routes. */
export function moveOrder(plan: Plan, orderId: string, routeId: string, position: number): Plan {
  const withoutOrder = removeOrder(plan, orderId);
  const orderIds = insertAt(withoutOrder[routeId].orderIds, position, orderId);
  return updateRoute(withoutOrder, routeId, { orderIds });
}

export const applySequence = (plan: Plan, routeId: string, orderIds: string[]) =>
  updateRoute(plan, routeId, { orderIds });

/** If another route already uses the vehicle, both routes swap vehicles. */
export function assignVehicle(plan: Plan, routeId: string, vehicleId: string): Plan {
  const otherRouteId = findRouteOfVehicle(plan, vehicleId);
  const currentVehicleId = plan[routeId].vehicleId;
  const swapped = otherRouteId ? updateRoute(plan, otherRouteId, { vehicleId: currentVehicleId }) : plan;
  return updateRoute(swapped, routeId, { vehicleId });
}

const hasChanged = (before: PlannedRoute, after: PlannedRoute) =>
  before.vehicleId !== after.vehicleId || before.orderIds.join() !== after.orderIds.join();

export const listChangedRoutes = (saved: Plan, current: Plan) =>
  Object.keys(current).filter((routeId) => hasChanged(saved[routeId], current[routeId]));

export const listUnassigned = (plan: Plan, orders: Order[]) =>
  orders.filter((order) => !order.onHold && !findRouteOfOrder(plan, order.id));

export type OrderStatus = 'routed' | 'unassigned' | 'onHold';

export function getOrderStatus(plan: Plan, order: Order): OrderStatus {
  if (order.onHold) return 'onHold';
  return findRouteOfOrder(plan, order.id) ? 'routed' : 'unassigned';
}

export type VehicleStatus = 'onRoute' | 'available' | 'inMaintenance';

export function getVehicleStatus(plan: Plan, vehicle: Vehicle): VehicleStatus {
  if (vehicle.inMaintenance) return 'inMaintenance';
  return findRouteOfVehicle(plan, vehicle.id) ? 'onRoute' : 'available';
}

export const countVehicles = (plan: Plan, vehicles: Vehicle[], status: VehicleStatus) =>
  vehicles.filter((vehicle) => getVehicleStatus(plan, vehicle) === status).length;
