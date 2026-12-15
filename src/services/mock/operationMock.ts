import type { Plan } from '../../domain/types';
import type { Operation, OperationService } from '../contracts';
import { DEPOT, INITIAL_PLAN, OPERATION_DATE, ORDERS, ROUTES, VEHICLES } from './data';

const DELAY_MS = 150;
const plansByDate: Record<string, Plan> = { [OPERATION_DATE]: INITIAL_PLAN };

const wait = () => new Promise((resolve) => setTimeout(resolve, DELAY_MS));

function buildOperation(date: string): Operation {
  const plan = plansByDate[date];
  if (!plan) return { depot: DEPOT, vehicles: VEHICLES, orders: [], routes: [], plan: {} };
  return { depot: DEPOT, vehicles: VEHICLES, orders: ORDERS, routes: ROUTES, plan };
}

/** Saves in memory only: reloading the page restores the initial plan. */
export const operationMock: OperationService = {
  async load(date) {
    await wait();
    return buildOperation(date);
  },

  async save(date, plan) {
    await wait();
    plansByDate[date] = plan;
  },
};
