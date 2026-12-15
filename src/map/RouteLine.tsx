import type { RouteSummary } from '../domain/types';
import { drawArrows, splitPath, toSvgPath } from './drawing';
import { MapLayer } from './MapLayer';
import type { Viewport } from './viewport';

export type Emphasis = 'focused' | 'normal' | 'dimmed';

const LINE_WIDTH: Record<Emphasis, number> = { focused: 5, normal: 3.2, dimmed: 3.2 };
const SAVED_PATH_COLOR = '#4a5663';

type Props = {
  summary: RouteSummary;
  /** Present only when the route changed: draws the old path in dashed gray. */
  savedSummary?: RouteSummary;
  emphasis: Emphasis;
  viewport: Viewport;
};

export function RouteLine({ summary, savedSummary, emphasis, viewport }: Props) {
  const { outbound, inbound } = splitPath(summary);
  const { color } = summary.route;
  const toMapUnits = (pixels: number) => pixels / viewport.scale;
  const width = LINE_WIDTH[emphasis];
  const dashes = `${toMapUnits(7)} ${toMapUnits(5)}`;

  return (
    <MapLayer viewport={viewport} className={emphasis}>
      {savedSummary && (
        <path
          d={toSvgPath(splitPath(savedSummary).outbound)}
          stroke={SAVED_PATH_COLOR}
          strokeWidth={toMapUnits(3)}
          strokeDasharray={dashes}
        />
      )}
      <path d={toSvgPath(inbound)} stroke={color} strokeWidth={toMapUnits(width - 1.5)} strokeDasharray={dashes} />
      <path d={toSvgPath(outbound)} stroke="#fff" strokeWidth={toMapUnits(width + 3)} />
      <path d={toSvgPath(outbound)} stroke={color} strokeWidth={toMapUnits(width)} />
      {emphasis === 'focused' && (
        <path d={drawArrows(outbound, viewport.scale)} stroke="#fff" strokeWidth={toMapUnits(1.6)} />
      )}
    </MapLayer>
  );
}
