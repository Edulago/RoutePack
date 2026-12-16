import { CornerDownLeft, Warehouse } from 'lucide-react';
import type { ReactNode } from 'react';
import { formatTime } from '../domain/format';
import type { RouteSummary } from '../domain/types';
import { useOperation } from '../state/OperationProvider';
import { StopRow } from './StopRow';

const DepotRow = ({ icon, text, time }: { icon: ReactNode; text: string; time: number }) => (
  <li className="depot-row">
    {icon}
    {text}
    <span className="push-right">{formatTime(time)}</span>
  </li>
);

export function StopList({ summary, detailed }: { summary: RouteSummary; detailed?: boolean }) {
  const { savedPlan, settings, depot } = useOperation();
  const { route, orders, arrivals, departure, end } = summary;
  const savedOrderIds = savedPlan.routes[route.id].orderIds;

  return (
    <ol className="stop-list">
      <DepotRow icon={<Warehouse size={15} />} text={`Saída do ${depot?.name}`} time={departure} />
      {orders.map((order, index) => (
        <StopRow
          key={order.id}
          order={order}
          summary={summary}
          number={index + 1}
          savedNumber={savedOrderIds.indexOf(order.id) + 1}
          arrival={arrivals[index]}
          color={route.color}
          detailed={detailed}
        />
      ))}
      {!orders.length && <li className="empty">Rota sem paradas. Arraste um pedido até o cabeçalho.</li>}
      {settings.returnsToDepot && (
        <DepotRow icon={<CornerDownLeft size={15} />} text="Retorno à base" time={end} />
      )}
    </ol>
  );
}
