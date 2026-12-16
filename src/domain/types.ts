export type Coordinate = { lon: number; lat: number };

export type Depot = Coordinate & { name: string; address: string; district: string };

/** Weight in kg and dimensions in meters. Volume comes from the dimensions. */
export type Package = {
  id: string;
  name: string;
  weight: number;
  length: number;
  width: number;
  height: number;
};

export type Product = { id: string; name: string; sku: string; packages: Package[] };

/** One kind of package of one product. `quantity` is always a whole number of packages. */
export type OrderItem = {
  id: string;
  productId: string;
  packageId: string;
  productName: string;
  packageName: string;
  packageWeight: number;
  packageVolume: number;
  quantity: number;
};

/** Times are minutes since midnight, volume is in m³ and weight in kg. */
export type Order = Coordinate & {
  /** Same as `orderNumber`, except for the extra parts of a split order. */
  id: string;
  orderNumber: string;
  /** What the user sees, such as "48260" or "48260 (parte 2)". */
  label: string;
  customer: string;
  zipCode: string;
  address: string;
  district: string;
  region: string;
  items: OrderItem[];
  /** Both are the sum of the items. */
  volume: number;
  weight: number;
  windowStart: number;
  windowEnd: number;
  onHold: boolean;
  isCancelled: boolean;
  /** Goes up on every edit. Tells whether a version used the current data. */
  revision: number;
};

export type Vehicle = {
  id: string;
  code: string;
  type: string;
  plate: string;
  driver: string;
  /** Internal measures, in meters. */
  length: number;
  width: number;
  height: number;
  /** Comes from the measures. */
  volumeCapacity: number;
  weightCapacity: number;
  costPerKm: number;
  inMaintenance: boolean;
};

export type Route = { id: string; region: string; color: string; driver: string };

export type PlannedRoute = { vehicleId: string; orderIds: string[] };

/** Packages of each item, keyed by item id. */
export type Quantities = Record<string, number>;

/** A split order has one part for each load. Together the parts always add up to the order. */
export type OrderPart = { id: string; quantities: Quantities };

export type Plan = {
  /** Keyed by route id. */
  routes: Record<string, PlannedRoute>;
  /** Keyed by order number. Orders that travel whole are not here. */
  parts: Record<string, OrderPart[]>;
};

/** The data a version was calculated with. Later edits in the records do not change old versions. */
export type Snapshot = { depot: Depot; orders: Order[]; vehicles: Vehicle[] };

/** Never changes after it is created. Every save or optimization creates another one. */
export type PlanVersion = {
  number: number;
  source: 'optimization' | 'manual';
  isApproved: boolean;
  routes: Route[];
  plan: Plan;
  snapshot: Snapshot;
};

export type Planning = {
  id: string;
  name: string;
  date: string;
  /** Order numbers chosen for this planning. */
  orderNumbers: string[];
  /** Vehicles the optimization may use. */
  vehicleIds: string[];
  versions: PlanVersion[];
};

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
  cost: number;
  volume: number;
  weight: number;
  volumeOccupancy: number;
  weightOccupancy: number;
  /** The limit the vehicle reaches first: volume or weight. */
  occupancy: number;
  level: LoadLevel;
  lateOrders: Order[];
};
