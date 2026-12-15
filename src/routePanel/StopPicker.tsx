import { Plus } from 'lucide-react';
import { formatPercent, formatVolume } from '../domain/format';
import type { RouteSummary } from '../domain/types';
import { useOperation } from '../state/OperationProvider';

type Props = { summary: RouteSummary; onClose: () => void };

/** Lists unassigned orders and the occupancy the vehicle would have with each one. */
export function StopPicker({ summary, onClose }: Props) {
  const { unassignedOrders, assignOrder } = useOperation();
  const { route, vehicle, volume } = summary;

  function pick(orderId: string) {
    assignOrder(orderId, route.id);
    onClose();
  }

  if (!unassignedOrders.length) return <p className="empty">Todos os pedidos liberados já têm rota.</p>;

  return (
    <div className="picker">
      <span className="muted">Pedidos não alocados. Cada um entra na posição de menor desvio.</span>
      {unassignedOrders.map((order) => {
        const newOccupancy = ((volume + order.volume) / vehicle.volumeCapacity) * 100;
        return (
          <button key={order.id} onClick={() => pick(order.id)}>
            <Plus size={14} />
            <span className="stop__text">
              {order.customer}
              <span className="muted">
                {order.district} · {formatVolume(order.volume)}
              </span>
            </span>
            <span className={newOccupancy > 100 ? 'text-exceeded' : 'muted'}>
              fica {formatPercent(newOccupancy)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
