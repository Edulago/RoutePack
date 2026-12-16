import { sumBy } from './collections';
import type { LoadLevel, Order, Route, RoutePath, RouteSummary, Settings, Vehicle } from './types';

/** Decimal sums can return 100.00000001. The tolerance avoids a false "exceeded". */
const TOLERANCE = 0.001;

export const DEFAULT_SETTINGS: Settings = {
  averageSpeed: 28,
  minutesPerStop: 12,
  departure: 450,
  lowOccupancyLimit: 60,
  returnsToDepot: true,
};

const travelMinutes = (km: number, speed: number) => (km / speed) * 60;

/** A vehicle that arrives before the window opens waits for it. */
export function calculateArrivals(orders: Order[], legsKm: number[], settings: Settings) {
  let clock = settings.departure;
  return orders.map((order, index) => {
    const travel = travelMinutes(legsKm[index] ?? 0, settings.averageSpeed);
    const arrival = Math.max(clock + travel, order.windowStart);
    clock = arrival + settings.minutesPerStop;
    return arrival;
  });
}

export const isLate = (order: Order, arrival: number) => arrival > order.windowEnd;

function classifyLoad(occupancy: number, lowLimit: number): LoadLevel {
  if (occupancy > 100 + TOLERANCE) return 'exceeded';
  return occupancy < lowLimit ? 'low' : 'ok';
}

function calculateEnd(arrivals: number[], returnKm: number, settings: Settings) {
  if (!arrivals.length) return settings.departure;
  const lastDeparture = arrivals[arrivals.length - 1] + settings.minutesPerStop;
  return lastDeparture + travelMinutes(returnKm, settings.averageSpeed);
}

export function summarizeRoute(
  route: Route,
  vehicle: Vehicle,
  orders: Order[],
  path: RoutePath,
  settings: Settings,
): RouteSummary {
  const legsKm = path.legs.map((leg) => leg.km);
  const arrivals = calculateArrivals(orders, legsKm, settings);
  const end = calculateEnd(arrivals, legsKm[orders.length] ?? 0, settings);
  const volume = sumBy(orders, (order) => order.volume);
  const weight = sumBy(orders, (order) => order.weight);
  const volumeOccupancy = (volume / vehicle.volumeCapacity) * 100;
  const weightOccupancy = (weight / vehicle.weightCapacity) * 100;
  const occupancy = Math.max(volumeOccupancy, weightOccupancy);

  return {
    route,
    vehicle,
    orders,
    path,
    arrivals,
    departure: settings.departure,
    end,
    duration: end - settings.departure,
    cost: path.km * vehicle.costPerKm,
    volume,
    weight,
    volumeOccupancy,
    weightOccupancy,
    occupancy,
    level: classifyLoad(occupancy, settings.lowOccupancyLimit),
    lateOrders: orders.filter((order, index) => isLate(order, arrivals[index])),
  };
}

export function calculateTotals(summaries: RouteSummary[]) {
  const volume = sumBy(summaries, (summary) => summary.volume);
  const capacity = sumBy(summaries, (summary) => summary.vehicle.volumeCapacity);
  return {
    routes: summaries.length,
    stops: sumBy(summaries, (summary) => summary.orders.length),
    km: sumBy(summaries, (summary) => summary.path.km),
    duration: sumBy(summaries, (summary) => summary.duration),
    cost: sumBy(summaries, (summary) => summary.cost),
    weight: sumBy(summaries, (summary) => summary.weight),
    volume,
    capacity,
    occupancy: capacity ? (volume / capacity) * 100 : 0,
  };
}
