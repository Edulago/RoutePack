import {
  DndContext,
  DragOverlay,
  MeasuringStrategy,
  PointerSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useRef, useState, type ReactNode } from 'react';
import { describeMove, dropOrder, type DropTarget } from '../domain/dragging';
import { formatWeight } from '../domain/format';
import { mergeUnassignedParts } from '../domain/partialLoad';
import { findRouteOfOrder } from '../domain/plan';
import type { Order, Plan } from '../domain/types';
import { useOperation } from '../state/OperationProvider';

/** Below this it is a click, not a drag. */
const MINIMUM_DISTANCE_PX = 5;

/** The list changes while dragging, so positions must be measured again. */
const MEASURING = { droppable: { strategy: MeasuringStrategy.Always } };

/** Scrolls the list only when the pointer is very close to its top or bottom. */
const AUTO_SCROLL = { threshold: { x: 0, y: 0.06 } };

const DraggedOrder = ({ order }: { order: Order }) => (
  <div className="dragged-order">
    <strong>{order.customer}</strong>
    <span className="muted">{formatWeight(order.weight)}</span>
  </div>
);

/** Wraps the lists. The plan changes during the movement, which is why the map follows it. */
export function StopDragging({ children }: { children: ReactNode }) {
  const { plan, ordersById, changePlan, selectOrder, focusRoute, showToast } = useOperation();
  const [draggedOrder, setDraggedOrder] = useState<Order | null>(null);
  const initialPlan = useRef<Plan>(plan);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: MINIMUM_DISTANCE_PX } }),
  );

  function handleStart({ active }: DragStartEvent) {
    const order = ordersById[active.id];
    initialPlan.current = plan;
    setDraggedOrder(order);
    selectOrder(null); // hides the popup, which would cover the map
    focusRoute(findRouteOfOrder(plan, order.id));
  }

  function handleOver({ active, over }: DragOverEvent) {
    if (!over) return;
    const newPlan = dropOrder(plan, String(active.id), over.data.current as DropTarget);
    if (newPlan !== plan) changePlan(newPlan);
  }

  function handleEnd({ active }: DragEndEvent) {
    const order = ordersById[active.id];
    setDraggedOrder(null);
    selectOrder(order.id);
    const merged = mergeUnassignedParts(plan);
    if (merged !== plan) changePlan(merged);
    const text = describeMove(initialPlan.current, plan, order);
    if (text) showToast(text, initialPlan.current);
  }

  function handleCancel() {
    setDraggedOrder(null);
    changePlan(initialPlan.current);
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      measuring={MEASURING}
      autoScroll={AUTO_SCROLL}
      onDragStart={handleStart}
      onDragOver={handleOver}
      onDragEnd={handleEnd}
      onDragCancel={handleCancel}
    >
      {children}
      <DragOverlay dropAnimation={null}>{draggedOrder && <DraggedOrder order={draggedOrder} />}</DragOverlay>
    </DndContext>
  );
}

/** A row that can be dragged and can also receive another one. */
export function useDraggableStop(orderId: string) {
  const target: DropTarget = { kind: 'stop', orderId };
  const { setNodeRef: setDraggableRef, listeners, isDragging } = useDraggable({ id: orderId });
  const { setNodeRef: setDroppableRef } = useDroppable({ id: `stop:${orderId}`, data: target });

  function setRef(element: HTMLElement | null) {
    setDraggableRef(element);
    setDroppableRef(element);
  }
  return { setRef, listeners, isDragging };
}

/** Route header (or "Unassigned") that accepts drops. */
export function useDroppableHeader(routeId: string | null) {
  const target: DropTarget = { kind: 'route', routeId };
  return useDroppable({ id: `route:${routeId}`, data: target }).setNodeRef;
}
