import { describe, expect, it } from 'vitest';
import { indexById, sumBy } from '../../domain/collections';
import { DEFAULT_SETTINGS } from '../../domain/summary';
import { IMPORT_EXAMPLE, readOrders } from '../../domain/orderImport';
import { DEPOT, ORDERS, PRODUCTS } from './data';
import { geocode } from './geocoding';
import { operationMock } from './operationMock';

const load = () => operationMock.load();

describe('optimize', () => {
  it('serves each order once and respects both limits of every vehicle', async () => {
    const { orders, vehicles, plannings } = await load();
    const planning = await operationMock.optimize(plannings[0].id, DEFAULT_SETTINGS);
    const { plan } = planning.versions.at(-1)!;
    const ordersById = indexById(orders);
    const vehiclesById = indexById(vehicles);
    const routes = Object.values(plan.routes);

    const served = routes.flatMap(({ orderIds }) => orderIds);
    expect(new Set(served).size).toBe(served.length);
    // 48260 is heavier than any vehicle, so it is the only one left out.
    expect(planning.orderNumbers.filter((number) => !served.includes(number))).toEqual(['48260']);

    routes.forEach(({ vehicleId, orderIds }) => {
      const loaded = orderIds.map((id) => ordersById[id]);
      expect(sumBy(loaded, ({ weight }) => weight)).toBeLessThanOrEqual(vehiclesById[vehicleId].weightCapacity);
      expect(sumBy(loaded, ({ volume }) => volume)).toBeLessThanOrEqual(vehiclesById[vehicleId].volumeCapacity);
    });
  });

  it('adds a version and keeps the old ones', async () => {
    const before = (await load()).plannings[0].versions;
    const after = (await operationMock.optimize('P1', DEFAULT_SETTINGS)).versions;
    expect(after.slice(0, -1)).toEqual(before);
  });
});

it('approves one version at a time', async () => {
  await operationMock.approveVersion('P1', 1);
  const planning = await operationMock.approveVersion('P1', 2);
  expect(planning.versions.filter(({ isApproved }) => isApproved).map(({ number }) => number)).toEqual([2]);
});

const draft = {
  orderNumber: '50001',
  customer: 'Fazenda Teste',
  zipCode: '',
  address: 'R. Um, 10',
  district: 'Portão',
  windowStart: 480,
  windowEnd: 1080,
  items: [{ productId: 'marandu', packageId: 'sack25', quantity: 4 }],
};

it('creates an order with weight, volume and place, and refuses a repeated number', async () => {
  const order = await operationMock.createOrder(draft);
  expect(order.weight).toBe(100);
  expect(order.volume).toBeCloseTo(0.24);
  expect(order.lat).toBeCloseTo(-25.48, 1);
  await expect(operationMock.createOrder(draft)).rejects.toThrow('já existe');
});

it('refuses a package with the name of another one', async () => {
  const measures = { weight: 25, length: 1, width: 1, height: 1 };
  await expect(operationMock.savePackage('marandu', null, { name: 'saco 25 KG', ...measures })).rejects.toThrow('já tem');
});

describe('editing records', () => {
  it('keeps a package with its own name and changes its measures', async () => {
    const measures = { weight: 25, length: 1, width: 1, height: 1 };
    const product = await operationMock.savePackage('piata', 'sack25', { name: 'Saco 25 kg', ...measures });
    expect(product.packages.map(({ id, length }) => [id, length])).toEqual([
      ['sack25', 1],
      ['bag1000', 1],
    ]);
  });

  it('does not change the versions that were already calculated', async () => {
    const before = (await load()).plannings[0].versions[0];
    await operationMock.updateOrder({ ...draft, orderNumber: '48201' });
    await operationMock.saveVehicle('V02', { ...before.snapshot.vehicles[0], weightCapacity: 1 });
    await operationMock.updateDepot({ name: 'Outro', address: 'R. Dois, 20', district: 'Batel' });
    const { plannings, orders, depot } = await load();
    expect(plannings[0].versions[0]).toEqual(before);
    expect(orders.find(({ id }) => id === '48201')).toMatchObject({ weight: 100, revision: 2 });
    expect(depot.name).toBe('Outro');
  });

  it('leaves cancelled orders out of the next version', async () => {
    await operationMock.cancelOrder('48202');
    const { versions } = await operationMock.optimize('P1', DEFAULT_SETTINGS);
    expect(versions.at(-1)!.snapshot.orders.map(({ id }) => id)).not.toContain('48202');
    expect(versions[0].snapshot.orders.map(({ id }) => id)).toContain('48202');
  });

  it('refuses a plate that another vehicle has', async () => {
    const { vehicles } = await load();
    await expect(operationMock.saveVehicle(null, { ...vehicles[0], code: 'X' })).rejects.toThrow('placa');
  });

  it('brings the sample data back', async () => {
    const { orders } = await operationMock.reset();
    expect(orders.find(({ id }) => id === '48202')?.isCancelled).toBe(false);
  });
});

it('finds the district of every sample order and of the import example', () => {
  const places = [...ORDERS, DEPOT, ...readOrders(IMPORT_EXAMPLE, PRODUCTS).drafts];
  places.forEach(({ address, district }) => expect(geocode(address, district), district).not.toBeNull());
});

it('keeps the exact place when the address does not change', async () => {
  const { orders } = await operationMock.reset();
  const order = orders.find(({ id }) => id === '48260')!;
  const items = order.items.map(({ productId, packageId, quantity }) => ({ productId, packageId, quantity }));
  const changed = await operationMock.updateOrder({ ...order, customer: 'Novo nome', items });
  expect([changed.lon, changed.lat]).toEqual([order.lon, order.lat]);
});
