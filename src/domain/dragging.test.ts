import { expect, it } from 'vitest';
import { describeMove, dropOrder } from './dragging';
import type { Order, Plan } from './types';

const plan: Plan = {
  routes: {
    A: { vehicleId: 'V1', orderIds: ['1', '2', '3'] },
    B: { vehicleId: 'V2', orderIds: ['4'] },
  },
  parts: {},
};
const order = { id: '1', customer: 'Bakery' } as Order;

it('takes the place of the stop it is dropped on', () => {
  expect(dropOrder(plan, '1', { kind: 'stop', orderId: '3' }).routes.A.orderIds).toEqual(['2', '3', '1']);
});

it('changes nothing when dropped on itself', () => {
  expect(dropOrder(plan, '1', { kind: 'stop', orderId: '1' })).toBe(plan);
});

it('goes to the end when dropped on another route header', () => {
  expect(dropOrder(plan, '1', { kind: 'route', routeId: 'B' }).routes.B.orderIds).toEqual(['4', '1']);
});

it('leaves the route when dropped on "Unassigned"', () => {
  expect(dropOrder(plan, '1', { kind: 'route', routeId: null }).routes.A.orderIds).toEqual(['2', '3']);
});

it('describes the move and ignores an order that returned to its place', () => {
  const moved = dropOrder(plan, '1', { kind: 'stop', orderId: '3' });
  expect(describeMove(plan, moved, order)).toBe('Bakery: parada 1 → 3');
  expect(describeMove(plan, plan, order)).toBeNull();
});
