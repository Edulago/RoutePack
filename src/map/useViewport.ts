import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import type { Point } from '../streetMap/projection';
import { getPointer } from './pointer';
import { useElementSize } from './useElementSize';
import { usePan } from './usePan';
import { centerOn, fitPoints, isVisible, keepInside, zoomBy, type Viewport } from './viewport';

const BUTTON_ZOOM = 1.4;
const WHEEL_SPEED = 0.0035;
const MAX_WHEEL_STEP = 80;

/** Zoom, pan and fit. The map fits `points` again whenever `fitKey` or the size changes. */
export function useViewport(points: Point[], fitKey: string, onBackgroundClick: () => void) {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const [viewport, setViewport] = useState<Viewport>({ x: 0, y: 0, scale: 0.5 });
  const layerRef = useRef<HTMLDivElement>(null);
  const size = useElementSize(container);
  const isReady = size.width > 0 && points.length > 0;

  const fit = () => setViewport(fitPoints(points, size));
  const zoom = (factor: number, anchor?: Point) =>
    setViewport((current) => zoomBy(current, factor, size, anchor));

  const reveal = (point: Point) => {
    if (!isReady || isVisible(point, viewport, size)) return;
    setViewport(centerOn(point, viewport.scale, size));
  };

  const fitAgain = useEffectEvent(fit);
  useEffect(() => {
    // The size is only known after the map is on the screen, so this cannot happen during render.
    // oxlint-disable-next-line react/set-state-in-effect
    if (isReady) fitAgain();
  }, [isReady, size, fitKey]);

  const handleWheel = useEffectEvent((event: WheelEvent, target: HTMLElement) => {
    event.preventDefault();
    const step = Math.max(-MAX_WHEEL_STEP, Math.min(MAX_WHEEL_STEP, event.deltaY));
    zoom(Math.exp(-step * WHEEL_SPEED), getPointer(event, target));
  });

  // React registers "wheel" as passive, so preventDefault only works with a native listener.
  useEffect(() => {
    if (!container) return;
    const listener = (event: WheelEvent) => handleWheel(event, container);
    container.addEventListener('wheel', listener, { passive: false });
    return () => container.removeEventListener('wheel', listener);
  }, [container]);

  // While panning only the layer moves; the state changes once, at the end.
  const moveLayer = ({ x, y }: Point) => {
    if (layerRef.current) layerRef.current.style.transform = `translate(${x}px, ${y}px)`;
  };
  const resetLayer = useEffectEvent(() => moveLayer({ x: 0, y: 0 }));
  useLayoutEffect(() => resetLayer(), [viewport]);

  const panHandlers = usePan({
    onMove: moveLayer,
    onEnd: ({ x, y }) =>
      setViewport((current) => keepInside({ ...current, x: current.x + x, y: current.y + y }, size)),
    onClick: onBackgroundClick,
  });

  return {
    viewport,
    size,
    fit,
    reveal,
    zoomIn: () => zoom(BUTTON_ZOOM),
    zoomOut: () => zoom(1 / BUTTON_ZOOM),
    layerRef,
    containerProps: { ref: setContainer, ...panHandlers },
  };
}
