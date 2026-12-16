import { describe, expect, it } from 'vitest';
import { expandParts, getAvailable, mergeUnassignedParts, setLoad } from './partialLoad';
import { listChangedRoutes, moveOrder, removeOrder } from './plan';
import type { Order, Plan } from './types';

const order = {
  id: '9',
  orderNumber: '9',
  label: '9',
  items: [
    { id: 'bag', packageWeight: 1000, packageVolume: 1.5, quantity: 4 },
    { id: 'sack', packageWeight: 25, packageVolume: 0.06, quantity: 20 },
  ],
} as Order;

const plan: Plan = {
  routes: { A: { vehicleId: 'V1', orderIds: ['9'] }, B: { vehicleId: 'V2', orderIds: [] } },
  parts: {},
};

const weights = (changed: Plan) => expandParts([order], changed).map(({ id, weight }) => [id, weight]);
const split = setLoad(plan, order, '9', { bag: 3, sack: 0 });

describe('setLoad', () => {
  it('keeps the load in the route and creates the balance', () => {
    expect(weights(split)).toEqual([
      ['9', 3000],
      ['9.2', 1500],
    ]);
    expect(split.routes).toBe(plan.routes);
  });

  it('marks the route as changed, even with the same stops', () => {
    expect(listChangedRoutes(plan, split)).toEqual(['A']);
  });

  it('becomes a whole order again when it takes the balance back', () => {
    expect(getAvailable(split, order, '9')).toEqual({ bag: 4, sack: 20 });
    expect(setLoad(split, order, '9', { bag: 4, sack: 20 })).toEqual(plan);
  });

  it('does not offer packages that another route already carries', () => {
    const both = moveOrder(split, '9.2', 'B', 0);
    expect(getAvailable(both, order, '9')).toEqual({ bag: 3, sack: 0 });
  });

  it('splits into more than two loads without losing packages', () => {
    const both = moveOrder(split, '9.2', 'B', 0);
    const three = setLoad(both, order, '9.2', { bag: 1, sack: 5 });
    expect(weights(three)).toEqual([
      ['9', 3000],
      ['9.2', 1125],
      ['9.3', 375],
    ]);
  });

  it('ignores an empty load', () => {
    expect(setLoad(plan, order, '9', { bag: 0, sack: 0 })).toBe(plan);
  });
});

describe('mergeUnassignedParts', () => {
  it('joins the parts when none of them has a route', () => {
    expect(mergeUnassignedParts(removeOrder(split, '9')).parts).toEqual({});
  });

  it('joins only what has no route', () => {
    const both = moveOrder(split, '9.2', 'B', 0);
    const three = setLoad(both, order, '9.2', { bag: 1, sack: 5 });
    expect(weights(mergeUnassignedParts(removeOrder(three, '9.2')))).toEqual([
      ['9', 3000],
      ['9.2', 1500],
    ]);
  });

  it('changes nothing when the balance is the only part without a route', () => {
    expect(mergeUnassignedParts(split)).toBe(split);
  });
});
