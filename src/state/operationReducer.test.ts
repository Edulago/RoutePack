import { expect, it } from 'vitest';
import type { Plan } from '../domain/types';
import { INITIAL_STATE, operationReducer } from './operationReducer';

const createPlan = (...orderIds: string[]): Plan => ({ routes: { A: { vehicleId: 'V1', orderIds } }, parts: {} });

const original = createPlan('1', '2', '3');
const first = createPlan('2', '1', '3');
const second = createPlan('3', '2', '1');
const initialState = { ...INITIAL_STATE, plan: original };

it('offers undo for a change with a message', () => {
  const state = operationReducer(initialState, {
    type: 'planChanged',
    basedOn: original,
    plan: first,
    message: 'Moved',
  });
  expect(state.toast).toEqual({ text: 'Moved', previousPlan: original });
});

it('drops the old undo when another change comes after it', () => {
  const afterFirst = operationReducer(initialState, {
    type: 'planChanged',
    basedOn: original,
    plan: first,
    message: 'Moved',
  });
  const afterSecond = operationReducer(afterFirst, { type: 'planChanged', basedOn: first, plan: second });
  expect(afterSecond.plan).toBe(second);
  expect(afterSecond.toast).toBeNull();
});

it('ignores a result calculated from an outdated plan', () => {
  const current = operationReducer(initialState, { type: 'planChanged', basedOn: original, plan: first });
  const late = operationReducer(current, {
    type: 'planChanged',
    basedOn: original,
    plan: second,
    message: 'Optimized',
  });
  expect(late).toBe(current);
});
