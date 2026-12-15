import type { ReactNode } from 'react';
import type { Viewport } from './viewport';

type Props = { viewport: Viewport; className?: string; children: ReactNode };

/** SVG drawn in map coordinates and moved to the screen by the viewport. */
export const MapLayer = ({ viewport: { x, y, scale }, className = '', children }: Props) => (
  <svg className={`map-layer ${className}`} aria-hidden="true">
    <g transform={`translate(${x} ${y}) scale(${scale})`}>{children}</g>
  </svg>
);
