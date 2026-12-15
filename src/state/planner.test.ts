import { describe, expect, it } from 'vitest';
import { indexById, moveItem } from '../domain/collections';
import { formatKm, formatTime } from '../domain/format';
import { DEFAULT_SETTINGS, summarizeRoute } from '../domain/summary';
import { routingService } from '../services';
import { DEPOT, INITIAL_PLAN, ORDERS, ROUTES, VEHICLES } from '../services/mock/data';
import { findInsertPosition, getRoutePoints, optimizeOrders } from './planner';

const ordersById = indexById(ORDERS);
const routesById = indexById(ROUTES);
const vehiclesById = indexById(VEHICLES);
const getOrders = (routeId: string) => INITIAL_PLAN[routeId].orderIds.map((id) => ordersById[id]);

async function summarize(routeId: string, orders = getOrders(routeId), vehicleId = INITIAL_PLAN[routeId].vehicleId) {
  const path = await routingService.getPath(getRoutePoints(DEPOT, orders, true));
  return summarizeRoute(routesById[routeId], vehiclesById[vehicleId], orders, path, DEFAULT_SETTINGS);
}

describe('reference numbers', () => {
  it.each([
    ['R-101', 84, 88, '51,4 km', '13:42', 'ok', '48,1 km'],
    ['R-102', 107, 93, '32,5 km', '10:59', 'exceeded', '31,8 km'],
  ])('%s', async (routeId, volume, weight, km, end, level, optimizedKm) => {
    const summary = await summarize(routeId);
    const optimized = await optimizeOrders(DEPOT, getOrders(routeId), DEFAULT_SETTINGS);

    expect(Math.round(summary.volumeOccupancy)).toBe(volume);
    expect(Math.round(summary.weightOccupancy)).toBe(weight);
    expect(formatKm(summary.path.km)).toBe(km);
    expect(formatTime(summary.end)).toBe(end);
    expect(summary.level).toBe(level);
    expect(formatKm(optimized.km)).toBe(optimizedKm);
  });
});

it('changing the sequence changes the distance', async () => {
  const summary = await summarize('R-101', moveItem(getOrders('R-101'), 1, 3));
  expect(formatKm(summary.path.km)).toBe('58,6 km');
});

it('a larger vehicle solves the excess on R-102', async () => {
  expect((await summarize('R-102', undefined, 'V07')).level).toBe('ok');
});

it('finds the position that adds the least distance', async () => {
  const position = await findInsertPosition(DEPOT, getOrders('R-101'), ordersById['48251'], DEFAULT_SETTINGS);
  expect(position + 1).toBe(1);
});

it('handles an empty route', async () => {
  const summary = await summarize('R-101', []);
  expect([summary.path.km, summary.duration, summary.volume]).toEqual([0, 0, 0]);
});
