import { GripVertical } from 'lucide-react';
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import type { Order } from '../domain/types';
import { useOperation } from '../state/OperationProvider';
import { useDraggableStop } from './StopDragging';

const OFFSET_BY_KEY: Record<string, number> = { ArrowUp: -1, ArrowDown: 1 };

type Props = {
  order: Order;
  /** Goes before the name, such as the stop number. */
  badge?: ReactNode;
  /** Goes after the name. */
  tag?: ReactNode;
  measures: ReactNode;
  /** Third line of text. Makes the row taller. */
  detail?: ReactNode;
  /** Buttons outside the draggable area. */
  action?: ReactNode;
};

/** Row that can be selected, dragged and moved with the arrow keys. Used by routes and by "Unassigned". */
export function OrderRow({ order, badge, tag, measures, detail, action }: Props) {
  const { selectedOrderId, selectOrder, moveStop } = useOperation();
  const { setRef, listeners, isDragging } = useDraggableStop(order.id);
  const element = useRef<HTMLLIElement>(null);
  const isSelected = selectedOrderId === order.id;

  useEffect(() => {
    if (isSelected) element.current?.scrollIntoView({ block: 'nearest' });
  }, [isSelected]);

  function moveWithKeyboard(event: KeyboardEvent) {
    const offset = OFFSET_BY_KEY[event.key];
    if (!offset) return;
    event.preventDefault();
    moveStop(order.id, offset);
  }

  return (
    <li ref={element} className={`stop ${isSelected ? 'selected' : ''} ${isDragging ? 'dragging' : ''} ${detail ? 'detailed' : ''}`}>
      <div ref={setRef} className="stop__draggable" {...listeners}>
        <button
          className="stop__grip"
          aria-label={`Mover ${order.customer}. Arraste ou use as setas para cima e para baixo`}
          onKeyDown={moveWithKeyboard}
        >
          <GripVertical size={15} />
        </button>
        <button
          className="stop__body"
          aria-pressed={isSelected}
          onClick={() => selectOrder(isSelected ? null : order.id)}
        >
          {badge}
          <span className="stop__text">
            <span className="stop__customer">
              <span className="ellipsis">{order.customer}</span>
              {tag}
            </span>
            <span className="muted ellipsis">
              {order.address} · {order.district}
            </span>
            {detail && <span className="ellipsis">{detail}</span>}
          </span>
          {measures}
        </button>
      </div>
      {action}
    </li>
  );
}
