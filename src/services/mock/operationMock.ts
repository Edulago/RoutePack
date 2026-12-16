import { allocateOrders, type AllocatedRoute } from '../../domain/allocation';
import { indexById } from '../../domain/collections';
import { createItem, getVolume, measureItems } from '../../domain/packages';
import type { Coordinate, Order, Planning, PlanVersion, Product, Route, Vehicle } from '../../domain/types';
import type { Catalog, OperationService, OrderDraft, PackageDraft } from '../contracts';
import { DEPOT, ORDERS, PLANNINGS, PRODUCTS, ROUTE_COLORS, VEHICLES } from './data';
import { geocode, getRegion } from './geocoding';
import { routingMock } from './routingMock';
import { readCatalog, writeCatalog } from './storage';

const DELAY_MS = 150;
const OPTIMIZATION_DELAY_MS = 900;
const FIRST_ROUTE_NUMBER = 101;

const SAMPLE: Catalog = {
  depot: DEPOT,
  products: PRODUCTS,
  orders: ORDERS,
  vehicles: VEHICLES,
  plannings: PLANNINGS,
};

let catalog = readCatalog() ?? SAMPLE;

function change(part: Partial<Catalog>) {
  catalog = { ...catalog, ...part };
  writeCatalog(catalog);
}

const wait = (milliseconds = DELAY_MS) => new Promise((resolve) => setTimeout(resolve, milliseconds));

const isSameText = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Replaces the item with the same id, or adds it at the end. */
const store = <T extends { id: string }>(items: T[], changed: T) =>
  items.some(({ id }) => id === changed.id)
    ? items.map((item) => (item.id === changed.id ? changed : item))
    : [...items, changed];

function find<T extends { id: string }>(items: T[], id: string): T {
  const item = items.find((other) => other.id === id);
  if (!item) throw new Error('Registro não encontrado');
  return item;
}

function storePlanning(planning: Planning) {
  change({ plannings: store(catalog.plannings, planning) });
  return planning;
}

const addVersion = (planning: Planning, version: Omit<PlanVersion, 'number' | 'isApproved'>) =>
  storePlanning({
    ...planning,
    versions: [...planning.versions, { ...version, number: planning.versions.length + 1, isApproved: false }],
  });

function findMainRegion(orders: Order[]) {
  const count = (region: string) => orders.filter((order) => order.region === region).length;
  return orders.map(({ region }) => region).reduce((best, region) => (count(region) > count(best) ? region : best));
}

const createRoute = ({ vehicle, orders }: AllocatedRoute, index: number): Route => ({
  id: `R-${FIRST_ROUTE_NUMBER + index}`,
  region: findMainRegion(orders),
  color: ROUTE_COLORS[index % ROUTE_COLORS.length],
  driver: vehicle.driver,
});

type Address = Coordinate & { address: string; district: string };

/** An address that did not change keeps its exact place. */
function locate({ address, district }: Omit<Address, 'lon' | 'lat'>, current?: Address): Coordinate {
  if (current?.address === address && current.district === district) return { lon: current.lon, lat: current.lat };
  const place = geocode(address, district);
  if (!place) throw new Error(`Bairro ${district || 'vazio'} não encontrado`);
  return place;
}

function checkSku(sku: string, productId?: string) {
  if (catalog.products.some((product) => product.id !== productId && isSameText(product.sku, sku)))
    throw new Error('Já existe um produto com esse SKU');
}

function checkPackage({ name, ...measures }: PackageDraft, others: { name: string }[]) {
  if (!name.trim()) throw new Error('Informe o nome da embalagem');
  if (!Object.values(measures).every((value) => value > 0)) throw new Error('Peso e medidas devem ser maiores que zero');
  if (others.some((other) => isSameText(other.name, name)))
    throw new Error('Este produto já tem uma embalagem com esse nome');
}

function buildOrder({ items: itemDrafts, ...data }: OrderDraft, current?: Order): Order {
  const place = locate(data, current);
  const productsById = indexById(catalog.products);
  const items = itemDrafts.map(({ productId, packageId, quantity }, index) => {
    const product = productsById[productId];
    return createItem(`${data.orderNumber}-${index + 1}`, product, indexById(product.packages)[packageId], quantity);
  });
  return {
    ...data,
    ...place,
    ...measureItems(items),
    id: data.orderNumber,
    label: data.orderNumber,
    region: getRegion(place),
    items,
    onHold: current?.onHold ?? false,
    isCancelled: false,
    revision: (current?.revision ?? 0) + 1,
  };
}

function storeOrder(order: Order) {
  change({ orders: store(catalog.orders, order) });
  return order;
}

export const operationMock: OperationService = {
  async load() {
    await wait();
    return catalog;
  },

  async reset() {
    await wait();
    catalog = SAMPLE;
    writeCatalog(null);
    return catalog;
  },

  async createProduct({ name, sku, package: firstPackage }) {
    await wait();
    checkSku(sku);
    checkPackage(firstPackage, []);
    const product: Product = {
      id: `product-${catalog.products.length + 1}`,
      name: name.trim(),
      sku: sku.trim(),
      packages: [{ ...firstPackage, name: firstPackage.name.trim(), id: 'package-1' }],
    };
    change({ products: store(catalog.products, product) });
    return product;
  },

  async updateProduct(productId, { name, sku }) {
    await wait();
    checkSku(sku, productId);
    const product = { ...find(catalog.products, productId), name: name.trim(), sku: sku.trim() };
    change({ products: store(catalog.products, product) });
    return product;
  },

  async savePackage(productId, packageId, draft) {
    await wait();
    const product = find(catalog.products, productId);
    checkPackage(
      draft,
      product.packages.filter(({ id }) => id !== packageId),
    );
    const saved = { ...draft, name: draft.name.trim(), id: packageId ?? `package-${product.packages.length + 1}` };
    const changed = { ...product, packages: store(product.packages, saved) };
    change({ products: store(catalog.products, changed) });
    return changed;
  },

  async createOrder(draft) {
    await wait();
    if (catalog.orders.some(({ id }) => id === draft.orderNumber))
      throw new Error(`O pedido ${draft.orderNumber} já existe`);
    return storeOrder(buildOrder(draft));
  },

  async updateOrder(draft) {
    await wait();
    return storeOrder(buildOrder(draft, find(catalog.orders, draft.orderNumber)));
  },

  async cancelOrder(orderNumber) {
    await wait();
    const order = find(catalog.orders, orderNumber);
    return storeOrder({ ...order, isCancelled: true, revision: order.revision + 1 });
  },

  /** Knows only the addresses of the orders. A real one would ask a CEP service. */
  async findAddress(zipCode) {
    await wait();
    const order = catalog.orders.find((item) => item.zipCode === zipCode);
    if (!order) throw new Error('CEP não encontrado. Preencha o endereço');
    return { street: order.address.split(',')[0], district: order.district };
  },

  async saveVehicle(vehicleId, draft) {
    await wait();
    const others = catalog.vehicles.filter(({ id }) => id !== vehicleId);
    if (others.some(({ plate }) => isSameText(plate, draft.plate))) throw new Error('Já existe um veículo com essa placa');
    if (others.some(({ code }) => isSameText(code, draft.code))) throw new Error('Já existe um veículo com esse código');
    const vehicle: Vehicle = {
      ...draft,
      id: vehicleId ?? `vehicle-${catalog.vehicles.length + 1}`,
      volumeCapacity: getVolume(draft),
    };
    change({ vehicles: store(catalog.vehicles, vehicle) });
    return vehicle;
  },

  async updateDepot(draft) {
    await wait();
    const depot = { ...draft, ...locate(draft, catalog.depot) };
    change({ depot });
    return depot;
  },

  async savePlanning(planningId, draft) {
    await wait();
    const versions = planningId ? find(catalog.plannings, planningId).versions : [];
    return storePlanning({ ...draft, id: planningId ?? `P${catalog.plannings.length + 1}`, versions });
  },

  async optimize(planningId, settings) {
    await wait(OPTIMIZATION_DELAY_MS);
    const planning = find(catalog.plannings, planningId);
    const orders = catalog.orders.filter(
      ({ orderNumber, onHold, isCancelled }) => planning.orderNumbers.includes(orderNumber) && !onHold && !isCancelled,
    );
    const vehicles = catalog.vehicles.filter(({ id, inMaintenance }) => planning.vehicleIds.includes(id) && !inMaintenance);
    const { depot } = catalog;
    const matrix = await routingMock.getMatrix([depot, ...orders]);
    const allocated = allocateOrders({ orders, vehicles, matrix, depot, settings });
    if (!allocated.length) throw new Error('Nenhum pedido cabe nos veículos escolhidos');

    const routes = allocated.map(createRoute);
    const planned = allocated.map(({ vehicle, orders: stops }, index) => [
      routes[index].id,
      { vehicleId: vehicle.id, orderIds: stops.map(({ id }) => id) },
    ]);
    return addVersion(planning, {
      source: 'optimization',
      routes,
      plan: { routes: Object.fromEntries(planned), parts: {} },
      snapshot: { depot, orders, vehicles },
    });
  },

  async saveVersion(planningId, basedOn, plan) {
    await wait();
    const planning = find(catalog.plannings, planningId);
    const { routes, snapshot } = planning.versions[basedOn - 1];
    return addVersion(planning, { source: 'manual', routes, plan, snapshot });
  },

  async approveVersion(planningId, number) {
    await wait();
    const planning = find(catalog.plannings, planningId);
    const versions = planning.versions.map((version) => ({ ...version, isApproved: version.number === number }));
    return storePlanning({ ...planning, versions });
  },
};
