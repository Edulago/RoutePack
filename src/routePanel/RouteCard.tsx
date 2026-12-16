import { ChevronRight, Plus, Waypoints } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LoadNotice } from '../components/LoadNotice';
import { ProgressBar } from '../components/Occupancy';
import { RouteTag } from '../components/ui';
import { formatDuration, formatKm, formatMoney, formatNumber, formatPercent, formatTimeRange, pluralize } from '../domain/format';
import type { RouteSummary } from '../domain/types';
import { useOperation } from '../state/OperationProvider';
import { ChangedTag } from './ChangedTag';
import { useDroppableHeader } from './StopDragging';
import { StopList } from './StopList';
import { StopPicker } from './StopPicker';

type Props = { summary: RouteSummary };

function RouteHeader({ summary, isOpen }: Props & { isOpen: boolean }) {
  const { toggleRoute } = useOperation();
  const { route, vehicle, orders, path, occupancy, weightOccupancy, volumeOccupancy } = summary;
  const setRef = useDroppableHeader(route.id);

  return (
    <button
      ref={setRef}
      id={`route-${route.id}`}
      className={`route-header ${isOpen ? 'open' : ''}`}
      aria-expanded={isOpen}
      onClick={() => toggleRoute(route.id)}
    >
      <span className="route-header__title">
        <RouteTag route={route} />
        <ChangedTag summary={summary} />
        <span className="muted push-right">{formatTimeRange(summary.departure, summary.end)}</span>
        <ChevronRight size={16} className="chevron" />
      </span>
      <span className="muted ellipsis">
        {vehicle.code} {vehicle.type} · {vehicle.plate} · {vehicle.driver || 'sem motorista'}
      </span>
      <span className="route-header__numbers">
        <span>{pluralize(orders.length, 'parada')}</span>
        <span>{formatKm(path.km)}</span>
        <span>{formatDuration(summary.duration)}</span>
        <strong className="push-right">{formatMoney(summary.cost)}</strong>
      </span>
      <span className="route-header__numbers">
        <span>
          {formatNumber(summary.weight, 0)} / {formatNumber(vehicle.weightCapacity, 0)} kg{' '}
          <strong className={weightOccupancy === occupancy ? `text-${summary.level}` : ''}>
            {formatPercent(weightOccupancy)}
          </strong>
        </span>
        <span className="push-right">
          {formatNumber(summary.volume)} / {formatNumber(vehicle.volumeCapacity)} m³{' '}
          <strong className={volumeOccupancy === occupancy ? `text-${summary.level}` : ''}>
            {formatPercent(volumeOccupancy)}
          </strong>
        </span>
      </span>
      <ProgressBar percent={occupancy} level={summary.level} />
      <LoadNotice summary={summary} />
    </button>
  );
}

function RouteBody({ summary }: Props) {
  const { optimizeRoutes } = useOperation();
  const [isPicking, setIsPicking] = useState(false);

  return (
    <>
      <div className="route-tools">
        <button className="button small" onClick={() => optimizeRoutes([summary])}>
          <Waypoints size={13} /> Otimizar
        </button>
        <button className="button small" aria-expanded={isPicking} onClick={() => setIsPicking(!isPicking)}>
          <Plus size={13} /> Adicionar parada
        </button>
        <Link className="push-right" to={`/routes/${summary.route.id}`}>
          Detalhes
        </Link>
      </div>
      {isPicking && <StopPicker summary={summary} onClose={() => setIsPicking(false)} />}
      <StopList summary={summary} />
    </>
  );
}

export function RouteCard({ summary }: Props) {
  const isOpen = useOperation().openRouteIds.includes(summary.route.id);

  return (
    <article className="route-card">
      <RouteHeader summary={summary} isOpen={isOpen} />
      {isOpen && <RouteBody summary={summary} />}
    </article>
  );
}
