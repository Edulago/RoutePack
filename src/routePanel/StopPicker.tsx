import { Plus } from 'lucide-react';
import { useState } from 'react';
import { formatPercent, formatWeight } from '../domain/format';
import type { Order, RouteSummary } from '../domain/types';
import { useOperation } from '../state/OperationProvider';
import { LoadDialog } from './LoadDialog';

type Props = { summary: RouteSummary; onClose: () => void };

/** Lists unassigned orders and the occupancy the vehicle would have with each one. */
export function StopPicker({ summary, onClose }: Props) {
  const { unassignedOrders, assignOrder } = useOperation();
  const { route, vehicle, volume, weight } = summary;

  const [partialOrder, setPartialOrder] = useState<Order | null>(null);

  function pick(orderId: string) {
    assignOrder(orderId, route.id);
    onClose();
  }

  if (!unassignedOrders.length) return <p className="empty">Todos os pedidos liberados já têm rota.</p>;

  return (
    <div className="picker">
      <span className="muted">Pedidos não alocados. Cada um entra na posição de menor desvio.</span>
      {unassignedOrders.map((order) => {
        const newOccupancy =
          Math.max((volume + order.volume) / vehicle.volumeCapacity, (weight + order.weight) / vehicle.weightCapacity) *
          100;
        return (
          <div key={order.id} className="picker__row">
            <button onClick={() => pick(order.id)}>
              <Plus size={14} />
              <span className="stop__text">
                {order.customer}
                <span className="muted">
                  {order.label} · {order.district} · {formatWeight(order.weight)}
                </span>
              </span>
              <span className={newOccupancy > 100 ? 'text-exceeded' : 'muted'}>fica {formatPercent(newOccupancy)}</span>
            </button>
            <button
              className="picker__part"
              aria-label={`Levar só parte de ${order.customer}`}
              onClick={() => setPartialOrder(order)}
            >
              Parte
            </button>
          </div>
        );
      })}
      {partialOrder && <LoadDialog order={partialOrder} summary={summary} onClose={onClose} />}
    </div>
  );
}
