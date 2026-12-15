import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader, SearchField, Select, StatusTag, toOptions } from '../components/ui';
import { matchesSearch, sortItems, sumBy, type Sorting } from '../domain/collections';
import { formatDate, formatNumber, formatTimeRange, pluralize } from '../domain/format';
import { findRouteOfOrder, getOrderStatus, type OrderStatus } from '../domain/plan';
import type { Order } from '../domain/types';
import { useOperation } from '../state/OperationProvider';

const STATUSES: Record<OrderStatus, { label: string; color: string }> = {
  routed: { label: 'Roteirizado', color: '#16845b' },
  unassigned: { label: 'Não alocado', color: '#d99a28' },
  onHold: { label: 'Aguardando liberação', color: '#697586' },
};

const STATUS_OPTIONS = [
  { value: '', label: 'Todos os status' },
  ...Object.entries(STATUSES).map(([value, { label }]) => ({ value, label })),
];

type Column = { field: keyof Order; label: string; isNumber?: boolean };

const COLUMNS: Column[] = [
  { field: 'id', label: 'Pedido' },
  { field: 'customer', label: 'Cliente' },
  { field: 'address', label: 'Endereço' },
  { field: 'district', label: 'Bairro' },
  { field: 'volume', label: 'Volume (m³)', isNumber: true },
  { field: 'weight', label: 'Peso (kg)', isNumber: true },
  { field: 'windowEnd', label: 'Janela' },
];

type HeaderProps = { column: Column; sorting: Sorting<Order>; onSort: (sorting: Sorting<Order>) => void };

function SortableHeader({ column: { field, label, isNumber }, sorting, onSort }: HeaderProps) {
  const isActive = sorting.field === field;
  const arrow = sorting.ascending ? '↑' : '↓';
  return (
    <th className={isNumber ? 'number' : ''}>
      <button onClick={() => onSort({ field, ascending: !isActive || !sorting.ascending })}>
        {label} {isActive && arrow}
      </button>
    </th>
  );
}

function OrderRow({ order }: { order: Order }) {
  const { plan, summaries, assignOrder, unassignOrder } = useOperation();
  const status = STATUSES[getOrderStatus(plan, order)];
  const routeOptions = [{ value: '', label: 'Sem rota' }, ...toOptions(summaries.map(({ route }) => route.id))];

  return (
    <tr>
      <td>{order.id}</td>
      <td>
        <strong>{order.customer}</strong>
      </td>
      <td>{order.address}</td>
      <td>{order.district}</td>
      <td className="number">{formatNumber(order.volume)}</td>
      <td className="number">{formatNumber(order.weight, 0)}</td>
      <td>{formatTimeRange(order.windowStart, order.windowEnd)}</td>
      <td>
        <StatusTag color={status.color}>{status.label}</StatusTag>
      </td>
      <td>
        <Select
          label={`Rota do pedido ${order.id}`}
          value={findRouteOfOrder(plan, order.id) ?? ''}
          options={routeOptions}
          disabled={order.onHold}
          onChange={(routeId) => (routeId ? assignOrder(order.id, routeId) : unassignOrder(order.id))}
        />
      </td>
    </tr>
  );
}

export function Orders() {
  const { date, orders, plan, summaries } = useOperation();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [routeId, setRouteId] = useState('');
  const [sorting, setSorting] = useState<Sorting<Order>>({ field: 'id', ascending: true });
  const status = params.get('status') ?? '';
  const setStatus = (value: string) => setParams(value ? { status: value } : {});

  const visibleOrders = orders.filter(
    (order) =>
      matchesSearch([order.id, order.customer, order.address, order.district], search) &&
      (!status || getOrderStatus(plan, order) === status) &&
      (!routeId || findRouteOfOrder(plan, order.id) === routeId),
  );

  return (
    <>
      <PageHeader title="Pedidos" subtitle={formatDate(date)} />
      <div className="filters">
        <SearchField
          label="Pesquisar pedidos"
          placeholder="Pedido, cliente, rua ou bairro"
          value={search}
          onChange={setSearch}
        />
        <Select label="Filtrar por status" value={status} options={STATUS_OPTIONS} onChange={setStatus} />
        <Select
          label="Filtrar por rota"
          value={routeId}
          options={[{ value: '', label: 'Todas as rotas' }, ...toOptions(summaries.map(({ route }) => route.id))]}
          onChange={setRouteId}
        />
        <span className="muted push-right">
          {visibleOrders.length} de {pluralize(orders.length, 'pedido')}
        </span>
      </div>
      <div className="table-area">
        <table>
          <thead>
            <tr>
              {COLUMNS.map((column) => (
                <SortableHeader key={column.field} column={column} sorting={sorting} onSort={setSorting} />
              ))}
              <th>Status</th>
              <th>Rota</th>
            </tr>
          </thead>
          <tbody>
            {sortItems(visibleOrders, sorting).map((order) => (
              <OrderRow key={order.id} order={order} />
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={4}>Total</td>
              <td className="number">{formatNumber(sumBy(visibleOrders, (order) => order.volume))}</td>
              <td className="number">{formatNumber(sumBy(visibleOrders, (order) => order.weight), 0)}</td>
              <td colSpan={3} />
            </tr>
          </tfoot>
        </table>
        {!visibleOrders.length && <p className="message">Nenhum pedido com esses filtros.</p>}
      </div>
    </>
  );
}
