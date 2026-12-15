import { Maximize, Minus, Plus } from 'lucide-react';
import type { RouteSummary } from '../domain/types';
import { useOperation } from '../state/OperationProvider';
import { UNITS_PER_KM } from '../streetMap/projection';

type ZoomProps = { zoomIn: () => void; zoomOut: () => void; fit: () => void };

export const ZoomControls = ({ zoomIn, zoomOut, fit }: ZoomProps) => (
  <div className="zoom-controls" data-no-pan>
    <button aria-label="Aproximar" onClick={zoomIn}>
      <Plus size={17} />
    </button>
    <button aria-label="Afastar" onClick={zoomOut}>
      <Minus size={17} />
    </button>
    <button aria-label="Enquadrar rotas" onClick={fit}>
      <Maximize size={16} />
    </button>
  </div>
);

/** Click a route to highlight it; click again to show all of them. */
export function RouteLegend({ summaries, focusedRouteId }: { summaries: RouteSummary[]; focusedRouteId?: string }) {
  const { focusRoute } = useOperation();

  return (
    <div className="route-legend" data-no-pan>
      {summaries.map(({ route }) => {
        const isFocused = focusedRouteId === route.id;
        return (
          <button
            key={route.id}
            aria-pressed={isFocused}
            className={focusedRouteId && !isFocused ? 'faded' : ''}
            onClick={() => focusRoute(isFocused ? null : route.id)}
          >
            <span style={{ background: route.color }} />
            {route.id}
          </button>
        );
      })}
    </div>
  );
}

const SCALE_STEPS_KM = [0.2, 0.5, 1, 2, 5];
const IDEAL_WIDTH_PX = 110;

export function ScaleBar({ scale }: { scale: number }) {
  const toPixels = (km: number) => km * UNITS_PER_KM * scale;
  const distanceToIdeal = (km: number) => Math.abs(toPixels(km) - IDEAL_WIDTH_PX);
  const km = SCALE_STEPS_KM.reduce((best, step) => (distanceToIdeal(step) < distanceToIdeal(best) ? step : best));

  return (
    <div className="scale-bar">
      {km < 1 ? `${km * 1000} m` : `${km} km`}
      <span style={{ width: toPixels(km) }} />
    </div>
  );
}

export const LineLegend = ({ hasSavedPath }: { hasSavedPath: boolean }) => (
  <div className="line-legend">
    <span>── entregas</span>
    <span>- - retorno</span>
    {hasSavedPath && <strong>- - cinza: percurso salvo</strong>}
    <span>Malha viária esquemática</span>
  </div>
);
