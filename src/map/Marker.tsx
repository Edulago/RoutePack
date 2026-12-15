import { Warehouse } from 'lucide-react';
import type { Depot, Order } from '../domain/types';
import { useOperation } from '../state/OperationProvider';
import { project } from '../streetMap/projection';
import { toScreen, type Viewport } from './viewport';

type OrderMarkerProps = {
  order: Order;
  viewport: Viewport;
  label: string;
  className: string;
  /** Without a number and a color it is an unassigned order. */
  number?: number;
  color?: string;
};

export function OrderMarker({ order, viewport, label, className, number, color }: OrderMarkerProps) {
  const { selectedOrderId, selectOrder } = useOperation();
  const { x, y } = toScreen(project(order), viewport);

  return (
    <button
      className={`marker ${className} ${order.id === selectedOrderId ? 'selected' : ''}`}
      style={{ left: x, top: y, background: color }}
      aria-label={`${label}: ${order.customer}`}
      onClick={() => selectOrder(order.id)}
    >
      {number}
    </button>
  );
}

export function DepotMarker({ depot, viewport }: { depot: Depot; viewport: Viewport }) {
  const { x, y } = toScreen(project(depot), viewport);
  return (
    <div className="depot-marker" style={{ left: x, top: y }}>
      <Warehouse size={15} />
      <span>{depot.name}</span>
    </div>
  );
}
