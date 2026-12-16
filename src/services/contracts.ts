import type {
  Coordinate,
  Depot,
  Order,
  Package,
  Plan,
  Planning,
  Product,
  RoutePath,
  Settings,
  Vehicle,
} from '../domain/types';

/** Everything the pages need. Plannings point to orders and vehicles by id. */
export type Catalog = {
  depot: Depot;
  products: Product[];
  orders: Order[];
  vehicles: Vehicle[];
  plannings: Planning[];
};

export type PackageDraft = Omit<Package, 'id'>;
export type ProductDraft = { name: string; sku: string; package: PackageDraft };

export type OrderDraft = {
  orderNumber: string;
  customer: string;
  zipCode: string;
  address: string;
  district: string;
  windowStart: number;
  windowEnd: number;
  items: { productId: string; packageId: string; quantity: number }[];
};

export type VehicleDraft = Omit<Vehicle, 'id' | 'volumeCapacity'>;
export type DepotDraft = Pick<Depot, 'name' | 'address' | 'district'>;
export type FoundAddress = { street: string; district: string };

export type PlanningDraft = Pick<Planning, 'name' | 'date' | 'orderNumbers' | 'vehicleIds'>;

// Methods return promises even in the mock, so an API can replace it without changing the pages.

export interface OperationService {
  load(): Promise<Catalog>;
  /** Rejects with a message for the user when the data is not valid. The same goes for the other methods. */
  createProduct(draft: ProductDraft): Promise<Product>;
  updateProduct(productId: string, draft: Pick<Product, 'name' | 'sku'>): Promise<Product>;
  /** Without `packageId` it adds a package. */
  savePackage(productId: string, packageId: string | null, draft: PackageDraft): Promise<Product>;
  createOrder(draft: OrderDraft): Promise<Order>;
  updateOrder(draft: OrderDraft): Promise<Order>;
  cancelOrder(orderNumber: string): Promise<Order>;
  findAddress(zipCode: string): Promise<FoundAddress>;
  /** Without `vehicleId` it adds a vehicle. */
  saveVehicle(vehicleId: string | null, draft: VehicleDraft): Promise<Vehicle>;
  updateDepot(draft: DepotDraft): Promise<Depot>;
  /** Without `planningId` it creates a planning. Old versions stay as they were. */
  savePlanning(planningId: string | null, draft: PlanningDraft): Promise<Planning>;
  /** Chooses the vehicle and the sequence of every order. Returns the planning with a new version. */
  optimize(planningId: string, settings: Settings): Promise<Planning>;
  /** Saves a manual change as a new version. */
  saveVersion(planningId: string, basedOn: number, plan: Plan): Promise<Planning>;
  approveVersion(planningId: string, number: number): Promise<Planning>;
  /** Deletes everything the user created and brings the sample data back. */
  reset(): Promise<Catalog>;
}

export interface RoutingService {
  getPath(points: Coordinate[]): Promise<RoutePath>;
  /** Km between every pair: result[origin][destination]. */
  getMatrix(points: Coordinate[]): Promise<number[][]>;
}
