import { useRef, type PointerEvent } from 'react';
import type { Point } from '../streetMap/projection';
import { getPointer } from './pointer';

const CLICK_TOLERANCE_PX = 4;
const IGNORE_PAN = 'button, [data-no-pan]';

type Handlers = { onMove: (offset: Point) => void; onEnd: (offset: Point) => void; onClick: () => void };

/** Reports how far the pointer moved since it was pressed. A press without movement is a click. */
export function usePan({ onMove, onEnd, onClick }: Handlers) {
  const start = useRef<Point | null>(null);

  function getOffset(event: PointerEvent<HTMLElement>): Point | null {
    if (!start.current) return null;
    const pointer = getPointer(event, event.currentTarget);
    return { x: pointer.x - start.current.x, y: pointer.y - start.current.y };
  }

  function handleDown(event: PointerEvent<HTMLElement>) {
    if (event.button !== 0 || (event.target as Element).closest(IGNORE_PAN)) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    start.current = getPointer(event, event.currentTarget);
  }

  function handleMove(event: PointerEvent<HTMLElement>) {
    const offset = getOffset(event);
    if (offset) onMove(offset);
  }

  function handleUp(event: PointerEvent<HTMLElement>) {
    const offset = getOffset(event);
    start.current = null;
    if (!offset) return;
    if (Math.hypot(offset.x, offset.y) < CLICK_TOLERANCE_PX) onClick();
    onEnd(offset);
  }

  return {
    onPointerDown: handleDown,
    onPointerMove: handleMove,
    onPointerUp: handleUp,
    onPointerCancel: handleUp,
  };
}
