import { RefreshCw } from 'lucide-react';
import { useEffect, useEffectEvent, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SaveBar } from '../components/SaveBar';
import { Metric, Select, toOptions } from '../components/ui';
import { formatDate, formatNumber, formatPercent } from '../domain/format';
import { calculateTotals } from '../domain/summary';
import type { RouteSummary } from '../domain/types';
import { RouteMap } from '../map/RouteMap';
import { RouteCard } from '../routePanel/RouteCard';
import { StopDragging } from '../routePanel/StopDragging';
import { UnassignedGroup } from '../routePanel/UnassignedGroup';
import { INITIAL_DATE } from '../services';
import { useOperation } from '../state/OperationProvider';

function PlanningMetrics({ summaries }: { summaries: RouteSummary[] }) {
  const { vehicles } = useOperation();
  const totals = calculateTotals(summaries);

  return (
    <div className="metrics compact">
      <Metric label="Pedidos" value={totals.stops} />
      <Metric label="Rotas" value={totals.routes} />
      <Metric
        label={`Volume, ${formatPercent(totals.occupancy)} ocupado`}
        value={formatNumber(totals.volume)}
        unit={`/ ${formatNumber(totals.capacity)} m³`}
      />
      <Metric label="Veículos" value={totals.routes} unit={`de ${vehicles.length}`} />
    </div>
  );
}

function EmptyDate() {
  const { date, changeDate } = useOperation();
  return (
    <div className="empty-date">
      <strong>Nenhuma rota em {formatDate(date)}</strong>
      <span className="muted">Os pedidos desta data ainda não foram importados.</span>
      <button className="button" onClick={() => changeDate(INITIAL_DATE)}>
        Voltar para {formatDate(INITIAL_DATE)}
      </button>
    </div>
  );
}

/** Opens the route from links such as /planning?route=R-102. */
function useRouteFromUrl() {
  const { openRoute, isLoading } = useOperation();
  const routeId = useSearchParams()[0].get('route');

  const showRoute = useEffectEvent((id: string) => {
    openRoute(id);
    document.getElementById(`route-${id}`)?.scrollIntoView();
  });

  useEffect(() => {
    if (!isLoading && routeId) showRoute(routeId);
  }, [isLoading, routeId]);
}

export function Planning() {
  const { date, summaries, unassignedOrders, changedRouteIds, isLoading, changeDate, optimizeRoutes } =
    useOperation();
  const [region, setRegion] = useState('');
  useRouteFromUrl();

  const visibleSummaries = summaries.filter(({ route }) => !region || route.region === region);
  const regionOptions = [
    { value: '', label: 'Todas as regiões' },
    ...toOptions([...new Set(summaries.map(({ route }) => route.region))]),
  ];
  const hasChanges = changedRouteIds.length > 0;

  return (
    <div className="split">
      <section className="panel" aria-label="Rotas">
        <header className="panel__header">
          <h1>Planejamento de Rotas</h1>
          <button className="button push-right" onClick={() => optimizeRoutes(visibleSummaries)}>
            <RefreshCw size={14} /> Atualizar rotas
          </button>
          <input
            type="date"
            className="field"
            aria-label="Data da operação"
            title={hasChanges ? 'Salve ou descarte as alterações antes de trocar a data' : undefined}
            disabled={hasChanges}
            value={date}
            onChange={(event) => event.target.value && changeDate(event.target.value)}
          />
          <Select label="Região" value={region} options={regionOptions} onChange={setRegion} />
        </header>
        <PlanningMetrics summaries={visibleSummaries} />
        {!isLoading && !summaries.length ? (
          <EmptyDate />
        ) : (
          <div className="panel__list">
            <StopDragging>
              {visibleSummaries.map((summary) => (
                <RouteCard key={summary.route.id} summary={summary} />
              ))}
              <UnassignedGroup />
            </StopDragging>
          </div>
        )}
        <SaveBar />
      </section>
      <RouteMap summaries={visibleSummaries} unassignedOrders={unassignedOrders} fitKey={`${date}-${region}`} />
    </div>
  );
}
