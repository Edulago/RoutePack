import { ArrowDown, ArrowUp, PackageOpen, X } from 'lucide-react';
import { useState } from 'react';
import { formatTime, formatTimeRange, formatVolume, formatWeight } from '../domain/format';
import { describePackages } from '../domain/packages';
import { isLate } from '../domain/summary';
import type { Order, RouteSummary } from '../domain/types';
import { LoadDialog } from '../routePanel/LoadDialog';
import { useOperation } from '../state/OperationProvider';
import { project } from '../streetMap/projection';
import { toScreen, type Size, type Viewport } from './viewport';

const WIDTH = 280;
const HEIGHT = 300;
const MARGIN = 10;
const MARKER_GAP = 24;

/** Above the marker when there is room, below it otherwise. */
function getPosition(order: Order, viewport: Viewport, size: Size) {
  const { x, y } = toScreen(project(order), viewport);
  const left = Math.max(MARGIN, Math.min(size.width - WIDTH - MARGIN, x - WIDTH / 2));
  if (y < HEIGHT) return { left, top: y + MARKER_GAP };
  return { left, top: y - MARKER_GAP, transform: 'translateY(-100%)' };
}

function RouteControls({ order, index, summary }: { order: Order; index: number; summary: RouteSummary }) {
  const { moveStop } = useOperation();
  const [isEditingLoad, setIsEditingLoad] = useState(false);

  return (
    <div className="popup__actions">
      <button className="button small" disabled={index === 0} onClick={() => moveStop(order.id, -1)}>
        <ArrowUp size={13} /> Antes
      </button>
      <button
        className="button small"
        disabled={index === summary.orders.length - 1}
        onClick={() => moveStop(order.id, 1)}
      >
        <ArrowDown size={13} /> Depois
      </button>
      <button className="button small wide" onClick={() => setIsEditingLoad(true)}>
        <PackageOpen size={13} /> Editar carga
      </button>
      {isEditingLoad && <LoadDialog order={order} summary={summary} onClose={() => setIsEditingLoad(false)} />}
    </div>
  );
}

type Props = { order: Order; summary?: RouteSummary; viewport: Viewport; size: Size };

export function OrderPopup({ order, summary, viewport, size }: Props) {
  const { selectOrder } = useOperation();
  const index = summary ? summary.orders.indexOf(order) : -1;
  const arrival = summary?.arrivals[index] ?? null;

  return (
    <div className="popup" data-no-pan style={{ width: WIDTH, ...getPosition(order, viewport, size) }}>
      <header>
        <div>
          <strong style={{ color: summary?.route.color }}>
            {summary ? `${summary.route.id} · parada ${index + 1} de ${summary.orders.length}` : 'Não alocado'}
          </strong>
          <h2>{order.customer}</h2>
          <span className="muted">
            {order.address}, {order.district}
          </span>
        </div>
        <button aria-label="Fechar" onClick={() => selectOrder(null)}>
          <X size={15} />
        </button>
      </header>
      <dl>
        <dt>Pedido</dt>
        <dd>{order.label}</dd>
        <dt>Volume</dt>
        <dd>{formatVolume(order.volume)}</dd>
        <dt>Chegada</dt>
        <dd className={arrival !== null && isLate(order, arrival) ? 'text-exceeded' : ''}>
          {arrival === null ? '–' : formatTime(arrival)}
        </dd>
        <dt>Peso</dt>
        <dd>{formatWeight(order.weight)}</dd>
        <dt>Janela</dt>
        <dd>{formatTimeRange(order.windowStart, order.windowEnd)}</dd>
      </dl>
      <p className="popup__load">{describePackages(order.items)}</p>
      {summary && <RouteControls order={order} index={index} summary={summary} />}
    </div>
  );
}
