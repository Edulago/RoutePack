import { measureItems } from './packages';
import { findRouteOfOrder } from './plan';
import type { Order, OrderPart, Plan, Quantities } from './types';

// An order that does not travel whole is split into parts. Each part behaves as an order of its own:
// it has an id, sits in at most one route and can be dragged. The sum of the parts is always the order.

const toQuantities = (order: Order): Quantities =>
  Object.fromEntries(order.items.map(({ id, quantity }) => [id, quantity]));

const addQuantities = (a: Quantities, b: Quantities): Quantities =>
  Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((id) => [id, (a[id] ?? 0) + (b[id] ?? 0)]));

const isEmpty = (quantities: Quantities) => Object.values(quantities).every((quantity) => quantity === 0);

const getParts = (plan: Plan, order: Order): OrderPart[] =>
  plan.parts[order.orderNumber] ?? [{ id: order.orderNumber, quantities: toQuantities(order) }];

function buildPart(order: Order, part: OrderPart, index: number, count: number): Order {
  const items = order.items
    .map((item) => ({ ...item, quantity: part.quantities[item.id] ?? 0 }))
    .filter((item) => item.quantity > 0);
  const label = count > 1 ? `${order.orderNumber} (parte ${index + 1})` : order.orderNumber;
  return { ...order, id: part.id, label, items, ...measureItems(items) };
}

/** Replaces each split order with its parts. */
export const expandParts = (orders: Order[], plan: Plan): Order[] =>
  orders.flatMap((order) => {
    const parts = plan.parts[order.orderNumber];
    return parts ? parts.map((part, index) => buildPart(order, part, index, parts.length)) : [order];
  });

function createPartId(orderNumber: string, parts: OrderPart[]) {
  const usedIds = parts.map(({ id }) => id);
  let number = 2;
  while (usedIds.includes(`${orderNumber}.${number}`)) number++;
  return `${orderNumber}.${number}`;
}

function replaceParts(plan: Plan, orderNumber: string, parts: OrderPart[]): Plan {
  const { [orderNumber]: _, ...others } = plan.parts;
  const isWhole = parts.length === 1 && parts[0].id === orderNumber;
  return { ...plan, parts: isWhole ? others : { ...others, [orderNumber]: parts } };
}

/** The balance is what has no route yet. It can still be added to this load. */
const listBalance = (plan: Plan, parts: OrderPart[], partId: string) =>
  parts.filter(({ id }) => id !== partId && !findRouteOfOrder(plan, id));

/** How many packages of each item this load can carry: what it has now plus the balance. */
export function getAvailable(plan: Plan, order: Order, partId: string): Quantities {
  const parts = getParts(plan, order);
  const current = parts.find(({ id }) => id === partId)?.quantities ?? {};
  return listBalance(plan, parts, partId).reduce((total, part) => addQuantities(total, part.quantities), current);
}

/** Changes what the load carries. What is left goes back to "Unassigned". `order` is the whole order. */
export function setLoad(plan: Plan, order: Order, partId: string, chosen: Quantities): Plan {
  if (isEmpty(chosen)) return plan;
  const parts = getParts(plan, order);
  const balance = listBalance(plan, parts, partId);
  const available = getAvailable(plan, order, partId);
  const rest = Object.fromEntries(Object.entries(available).map(([id, total]) => [id, total - (chosen[id] ?? 0)]));

  const kept = parts
    .filter((part) => !balance.includes(part))
    .map((part) => (part.id === partId ? { ...part, quantities: chosen } : part));
  const newBalance = { id: balance[0]?.id ?? createPartId(order.orderNumber, parts), quantities: rest };
  return replaceParts(plan, order.orderNumber, isEmpty(rest) ? kept : [...kept, newBalance]);
}

/** Two parts of the same order without a route become one again. Called when a change ends, never during a drag. */
export function mergeUnassignedParts(plan: Plan): Plan {
  return Object.entries(plan.parts).reduce((merged, [orderNumber, parts]) => {
    const idle = parts.filter(({ id }) => !findRouteOfOrder(plan, id));
    if (idle.length === parts.length) return replaceParts(merged, orderNumber, [{ id: orderNumber, quantities: {} }]);
    if (idle.length < 2) return merged;
    const quantities = idle.reduce<Quantities>((total, part) => addQuantities(total, part.quantities), {});
    const routed = parts.filter((part) => !idle.includes(part));
    return replaceParts(merged, orderNumber, [...routed, { id: idle[0].id, quantities }]);
  }, plan);
}
