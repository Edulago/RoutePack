import { FileUp, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ImportDialog } from '../components/ImportDialog';
import { EditButton, PageHeader, SearchField, Select, StatusTag, toOptions } from '../components/ui';
import { matchesSearch, sortItems, sumBy, type Sorting } from '../domain/collections';
import { formatNumber, formatTimeRange, pluralize } from '../domain/format';
import { describePackages } from '../domain/packages';
import { findRouteOfOrder, getOrderStatus, type OrderStatus } from '../domain/plan';
import type { Order } from '../domain/types';
import { useOperation } from '../state/OperationProvider';

const STATUSES: Record<OrderStatus, { label: string; color: string }> = {
  routed: { label: 'Roteirizado', color: '#16845b' },
  unassigned: { label: 'Não alocado', color: '#d99a28' },
  outdated: { label: 'Alterado, otimize de novo', color: '#d99a28' },
  outside: { label: 'Fora do planejamento', color: '#c9d0d7' },
  onHold: { label: 'Aguardando liberação', color: '#697586' },
  cancelled: { label: 'Cancelado', color: '#b42318' },
};

const STATUS_OPTIONS = [
  { value: '', label: 'Todos os status' },
  ...Object.entries(STATUSES).map(([value, { label }]) => ({ value, label })),
];

/** Orders of the open version appear with its parts. The others, and the ones changed after it, as they are now. */
function useCurrentOrders() {
  const { catalogOrders, versionOrders, planningOrders } = useOperation();
  return catalogOrders.flatMap((order) => {
    const isInVersion = versionOrders.some(
      ({ orderNumber, revision }) => orderNumber === order.orderNumber && revision === order.revision,
    );
    return isInVersion ? planningOrders.filter(({ orderNumber }) => orderNumber === order.orderNumber) : [order];
  });
}

function useOrderStatus() {
  const { plan, versionOrders } = useOperation();
  return (order: Order) =>
    getOrderStatus(
      plan,
      order,
      versionOrders.find(({ orderNumber }) => orderNumber === order.orderNumber),
    );
}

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
  const navigate = useNavigate();
  const orderStatus = useOrderStatus()(order);
  const status = STATUSES[orderStatus];
  const routeOptions = [{ value: '', label: 'Sem rota' }, ...toOptions(summaries.map(({ route }) => route.id))];

  return (
    <tr>
      <td>{order.label}</td>
      <td>
        <strong>{order.customer}</strong>
        <span className="muted block">{describePackages(order.items)}</span>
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
          label={`Rota do pedido ${order.label}`}
          value={findRouteOfOrder(plan, order.id) ?? ''}
          options={routeOptions}
          disabled={orderStatus !== 'routed' && orderStatus !== 'unassigned'}
          onChange={(routeId) => (routeId ? assignOrder(order.id, routeId) : unassignOrder(order.id))}
        />
      </td>
      <td>
        {orderStatus !== 'cancelled' && (
          <EditButton label={`Editar pedido ${order.label}`} onClick={() => navigate(`/orders/${order.orderNumber}`)} />
        )}
      </td>
    </tr>
  );
}

export function Orders() {
  const { planning, versionNumber, plan, summaries } = useOperation();
  const orders = useCurrentOrders();
  const getStatus = useOrderStatus();
  const [isImporting, setIsImporting] = useState(false);
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [routeId, setRouteId] = useState('');
  const [sorting, setSorting] = useState<Sorting<Order>>({ field: 'id', ascending: true });
  const status = params.get('status') ?? '';
  const setStatus = (value: string) => setParams(value ? { status: value } : {});

  const visibleOrders = orders.filter(
    (order) =>
      matchesSearch([order.label, order.customer, order.address, order.district], search) &&
      // Cancelled orders would only get in the way, so they show up when the filter asks for them.
      (status ? getStatus(order) === status : !order.isCancelled) &&
      (!routeId || findRouteOfOrder(plan, order.id) === routeId),
  );

  return (
    <>
      <PageHeader title="Pedidos" subtitle={planning && `Rotas de ${planning.name}, versão ${versionNumber}`}>
        <span className="inline-group">
          <button className="button" onClick={() => setIsImporting(true)}>
            <FileUp size={14} /> Importar
          </button>
          <Link className="button primary" to="/orders/new">
            <Plus size={14} /> Novo pedido
          </Link>
        </span>
      </PageHeader>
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
          {pluralize(visibleOrders.length, 'pedido')}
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
              <th />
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
              <td className="number">
                {formatNumber(
                  sumBy(visibleOrders, (order) => order.weight),
                  0,
                )}
              </td>
              <td colSpan={4} />
            </tr>
          </tfoot>
        </table>
        {isImporting && <ImportDialog onClose={() => setIsImporting(false)} />}
        {!visibleOrders.length && <p className="message">Nenhum pedido com esses filtros.</p>}
      </div>
    </>
  );
}
