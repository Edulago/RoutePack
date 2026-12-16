import { RefreshCw } from 'lucide-react';
import { useEffect, useEffectEvent, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ApproveButton } from '../components/ApproveButton';
import { SaveBar } from '../components/SaveBar';
import { Metric, Select, toOptions } from '../components/ui';
import { formatDate, formatDuration, formatMoney, formatNumber, formatPercent } from '../domain/format';
import { calculateTotals } from '../domain/summary';
import type { RouteSummary } from '../domain/types';
import { RouteMap } from '../map/RouteMap';
import { RouteCard } from '../routePanel/RouteCard';
import { StopDragging } from '../routePanel/StopDragging';
import { UnassignedGroup } from '../routePanel/UnassignedGroup';
import { useOperation } from '../state/OperationProvider';

function PlanningMetrics({ summaries }: { summaries: RouteSummary[] }) {
  const { candidateVehicles } = useOperation();
  const totals = calculateTotals(summaries);

  return (
    <>
      <div className="metrics main">
        <Metric label="Distância" value={formatNumber(totals.km)} unit="km" />
        <Metric label="Tempo" value={formatDuration(totals.duration)} />
        <Metric label="Custo" value={formatMoney(totals.cost)} />
      </div>
      <div className="metrics compact">
        <Metric label="Paradas" value={totals.stops} />
        <Metric label="Rotas" value={totals.routes} />
        <Metric
          label={`Volume, ${formatPercent(totals.occupancy)} ocupado`}
          value={formatNumber(totals.volume)}
          unit={`/ ${formatNumber(totals.capacity)} m³`}
        />
        <Metric label="Veículos" value={totals.routes} unit={`de ${candidateVehicles.length}`} />
      </div>
    </>
  );
}

const EmptyPlanning = () => (
  <div className="empty-date">
    <strong>Este planejamento ainda não tem rotas</strong>
    <span className="muted">Nenhum pedido coube nos veículos escolhidos.</span>
    <Link className="button" to="/plannings">
      Ver planejamentos
    </Link>
  </div>
);

/** Chooses the planning and its version. Blocked while there are changes, which would be lost. */
function VersionPicker({ children }: { children: ReactNode }) {
  const { plannings, planning, version, versionNumber, unassignedOrders, changedRouteIds, openVersion } =
    useOperation();
  const hasChanges = changedRouteIds.length > 0;
  if (!planning) return null;

  return (
    <>
      <div className="panel__row">
        <Select
          label="Planejamento"
          value={planning.id}
          disabled={hasChanges}
          options={plannings.map(({ id, name, date }) => ({ value: id, label: `${name}, ${formatDate(date)}` }))}
          onChange={(id) => openVersion(id, plannings.find((item) => item.id === id)?.versions.length ?? 0)}
        />
      </div>
      <div className="panel__row">
        {children}
        <Select
          label="Versão"
          value={String(versionNumber)}
          disabled={hasChanges}
          options={planning.versions.map(({ number, isApproved }) => ({
            value: String(number),
            label: `Versão ${number}${isApproved ? ', aprovada' : ''}`,
          }))}
          onChange={(number) => openVersion(planning.id, Number(number))}
        />
        {version && (
          <ApproveButton
            planningId={planning.id}
            version={version}
            unassignedCount={unassignedOrders.length}
            isDisabled={hasChanges}
          />
        )}
      </div>
    </>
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
  const { planning, versionNumber, summaries, unassignedOrders, isLoading, optimizeRoutes } = useOperation();
  const [region, setRegion] = useState('');
  useRouteFromUrl();

  const visibleSummaries = summaries.filter(({ route }) => !region || route.region === region);
  const regionOptions = [
    { value: '', label: 'Todas as regiões' },
    ...toOptions([...new Set(summaries.map(({ route }) => route.region))]),
  ];

  return (
    <div className="split">
      <section className="panel" aria-label="Rotas">
        <header className="panel__header">
          <h1>Planejamento de Rotas</h1>
          <button className="button push-right" onClick={() => optimizeRoutes(visibleSummaries)}>
            <RefreshCw size={14} /> Atualizar rotas
          </button>
          <VersionPicker>
            <Select label="Região" value={region} options={regionOptions} onChange={setRegion} />
          </VersionPicker>
        </header>
        <PlanningMetrics summaries={visibleSummaries} />
        {!isLoading && !summaries.length ? (
          <EmptyPlanning />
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
      <RouteMap
        summaries={visibleSummaries}
        unassignedOrders={unassignedOrders}
        fitKey={`${planning?.id}-${versionNumber}-${region}`}
      />
    </div>
  );
}
