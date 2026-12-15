import type { Point } from '../streetMap/projection';

/** Pointer position relative to the top left corner of the container. */
export function getPointer(event: { clientX: number; clientY: number }, container: Element): Point {
  const box = container.getBoundingClientRect();
  return { x: event.clientX - box.left, y: event.clientY - box.top };
}
