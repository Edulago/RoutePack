import { sumBy } from './collections';
import { formatPercent, formatVolume, formatWeight } from './format';
import type { OrderStatus } from './plan';
import type { Order, RouteSummary } from './types';

export type Alert = {
  severity: 'error' | 'warning' | 'info';
  title: string;
  detail: string;
  action: string;
  link: string;
};

const linkToRoute = (routeId: string) => `/planning?route=${routeId}`;
const linkToStatus = (status: OrderStatus) => `/orders?status=${status}`;

export function describeExcess({ volume, weight, vehicle }: RouteSummary) {
  const extraVolume = volume - vehicle.volumeCapacity;
  if (extraVolume > 0) return `Excede em ${formatVolume(extraVolume)}`;
  return `Excede em ${formatWeight(weight - vehicle.weightCapacity)}`;
}

const createExcessAlert = (summary: RouteSummary): Alert => ({
  severity: 'error',
  title: `${summary.route.id} acima da capacidade`,
  detail: `${summary.vehicle.code}. ${describeExcess(summary)}`,
  action: 'Ajustar',
  link: linkToRoute(summary.route.id),
});

const createLateAlert = ({ route, lateOrders }: RouteSummary): Alert => ({
  severity: 'error',
  title: `${route.id} com chegada fora da janela`,
  detail: lateOrders.map((order) => order.customer).join(', '),
  action: 'Ver',
  link: linkToRoute(route.id),
});

const createLowOccupancyAlert = ({ route, vehicle, volumeOccupancy }: RouteSummary): Alert => ({
  severity: 'warning',
  title: `${route.id} com baixa ocupação`,
  detail: `${vehicle.code} em ${formatPercent(volumeOccupancy)}`,
  action: 'Ajustar',
  link: linkToRoute(route.id),
});

const createUnassignedAlert = (orders: Order[]): Alert => ({
  severity: 'warning',
  title: `Pedidos não alocados: ${orders.length}`,
  detail: `${formatVolume(sumBy(orders, (order) => order.volume))} sem veículo definido`,
  action: 'Alocar',
  link: linkToStatus('unassigned'),
});

const createOnHoldAlert = (orders: Order[]): Alert => ({
  severity: 'info',
  title: `Pedidos aguardando liberação: ${orders.length}`,
  detail: 'Ainda não podem entrar em rota',
  action: 'Ver',
  link: linkToStatus('onHold'),
});

export function listAlerts(summaries: RouteSummary[], unassigned: Order[], onHold: Order[]): Alert[] {
  return [
    ...summaries.filter(({ level }) => level === 'exceeded').map(createExcessAlert),
    ...summaries.filter(({ lateOrders }) => lateOrders.length).map(createLateAlert),
    ...summaries.filter(({ level }) => level === 'low').map(createLowOccupancyAlert),
    ...(unassigned.length ? [createUnassignedAlert(unassigned)] : []),
    ...(onHold.length ? [createOnHoldAlert(onHold)] : []),
  ];
}
