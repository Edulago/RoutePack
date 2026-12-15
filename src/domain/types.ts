export type Coordinate = { lon: number; lat: number };

export type Depot = Coordinate & { name: string };

/** Times are minutes since midnight, volume is in m³ and weight in kg. */
export type Order = Coordinate & {
  id: string;
  customer: string;
  address: string;
  district: string;
  region: string;
  volume: number;
  weight: number;
  windowStart: number;
  windowEnd: number;
  onHold: boolean;
};

export type Vehicle = {
  id: string;
  code: string;
  type: string;
  plate: string;
  volumeCapacity: number;
  weightCapacity: number;
  inMaintenance: boolean;
};

export type Route = { id: string; region: string; color: string; driver: string };

export type PlannedRoute = { vehicleId: string; orderIds: string[] };

/** Keyed by route id. */
export type Plan = Record<string, PlannedRoute>;

export type Settings = {
  averageSpeed: number;
  minutesPerStop: number;
  departure: number;
  lowOccupancyLimit: number;
  returnsToDepot: boolean;
};

export type Leg = { km: number; line: Coordinate[] };

export type RoutePath = { km: number; legs: Leg[] };

export type LoadLevel = 'ok' | 'low' | 'exceeded';

/** Everything here is derived from the plan. Never store it in state. */
export type RouteSummary = {
  route: Route;
  vehicle: Vehicle;
  orders: Order[];
  path: RoutePath;
  arrivals: number[];
  departure: number;
  end: number;
  duration: number;
  volume: number;
  weight: number;
  volumeOccupancy: number;
  weightOccupancy: number;
  level: LoadLevel;
  lateOrders: Order[];
};
