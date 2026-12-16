import { describe, expect, it } from 'vitest';
import { assignVehicle, listChangedRoutes, listUnassigned, moveOrder, removeOrder } from './plan';
import type { Order, Plan } from './types';

const plan: Plan = {
  routes: {
    A: { vehicleId: 'V1', orderIds: ['1', '2', '3'] },
    B: { vehicleId: 'V2', orderIds: ['4'] },
  },
  parts: {},
};

describe('moveOrder', () => {
  it('reorders inside the same route', () => {
    expect(moveOrder(plan, '1', 'A', 2).routes.A.orderIds).toEqual(['2', '3', '1']);
  });

  it('leaves the old route when it enters a new one', () => {
    const moved = moveOrder(plan, '2', 'B', 0);
    expect(moved.routes.A.orderIds).toEqual(['1', '3']);
    expect(moved.routes.B.orderIds).toEqual(['2', '4']);
  });

  it('does not change the original plan', () => {
    const copy = structuredClone(plan);
    moveOrder(plan, '2', 'B', 0);
    expect(plan).toEqual(copy);
  });
});

describe('assignVehicle', () => {
  it('swaps vehicles when the chosen one is on another route', () => {
    const changed = assignVehicle(plan, 'A', 'V2');
    expect([changed.routes.A.vehicleId, changed.routes.B.vehicleId]).toEqual(['V2', 'V1']);
  });

  it('only replaces the vehicle when the chosen one is free', () => {
    const changed = assignVehicle(plan, 'A', 'V9');
    expect([changed.routes.A.vehicleId, changed.routes.B.vehicleId]).toEqual(['V9', 'V2']);
  });
});

it('listChangedRoutes returns only what changed', () => {
  expect(listChangedRoutes(plan, plan)).toEqual([]);
  expect(listChangedRoutes(plan, removeOrder(plan, '4'))).toEqual(['B']);
});

it('listUnassigned skips routed orders and orders on hold', () => {
  const orders = [{ id: '1' }, { id: '8' }, { id: '9', onHold: true }] as Order[];
  expect(listUnassigned(plan, orders).map((order) => order.id)).toEqual(['8']);
});
