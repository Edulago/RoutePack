import { ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { sumBy } from '../domain/collections';
import { formatWeight, pluralize } from '../domain/format';
import { useOperation } from '../state/OperationProvider';
import { OrderRow } from './OrderRow';
import { useDroppableHeader } from './StopDragging';

export function UnassignedGroup() {
  const { unassignedOrders } = useOperation();
  const [isOpen, setIsOpen] = useState(true);
  const setRef = useDroppableHeader(null);
  const weight = sumBy(unassignedOrders, (order) => order.weight);

  return (
    <article className="route-card">
      <button
        ref={setRef}
        className={`route-header ${isOpen ? 'open' : ''}`}
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="route-header__title">
          <span className="color-square outlined" />
          <strong>Não alocados</strong>
          <span className="muted">
            {pluralize(unassignedOrders.length, 'pedido')} · {formatWeight(weight)}
          </span>
          <ChevronRight size={16} className="chevron push-right" />
        </span>
      </button>
      {isOpen && (
        <ul className="stop-list">
          {unassignedOrders.map((order) => (
            <OrderRow
              key={order.id}
              order={order}
              tag={order.id !== order.orderNumber && <span className="stop__change">saldo</span>}
              measures={<span className="muted">{formatWeight(order.weight)}</span>}
            />
          ))}
          {!unassignedOrders.length && <li className="empty">Todos os pedidos liberados já têm rota.</li>}
        </ul>
      )}
    </article>
  );
}
