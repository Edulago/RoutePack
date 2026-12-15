import type { Coordinate, Depot, Order, Plan, Route, RoutePath, Vehicle } from '../domain/types';

export type Operation = {
  depot: Depot;
  orders: Order[];
  vehicles: Vehicle[];
  routes: Route[];
  plan: Plan;
};

// Methods return promises even in the mock, so an API can replace it without changing the pages.

export interface OperationService {
  load(date: string): Promise<Operation>;
  save(date: string, plan: Plan): Promise<void>;
}

export interface RoutingService {
  getPath(points: Coordinate[]): Promise<RoutePath>;
  /** Km between every pair: result[origin][destination]. */
  getMatrix(points: Coordinate[]): Promise<number[][]>;
}
