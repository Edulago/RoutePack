import { ArrowLeft, Waypoints } from 'lucide-react';
import { useEffect, useEffectEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CargoBar } from '../components/CargoBar';
import { LoadNotice } from '../components/LoadNotice';
import { SaveBar } from '../components/SaveBar';
import { VolumeOccupancy, WeightOccupancy } from '../components/Occupancy';
import { Metric, RouteTag, Select } from '../components/ui';
import { formatDuration, formatKm, formatMoney, formatTimeRange, formatVolume } from '../domain/format';
import type { RouteSummary, Vehicle } from '../domain/types';
import { RouteMap } from '../map/RouteMap';
import { ChangedTag } from '../routePanel/ChangedTag';
import { StopDragging } from '../routePanel/StopDragging';
import { StopList } from '../routePanel/StopList';
import { useOperation } from '../state/OperationProvider';

const toVehicleOption = ({ id, code, type, volumeCapacity, inMaintenance }: Vehicle) => ({
  value: id,
  label: `${code} ${type}, ${inMaintenance ? 'em manutenção' : formatVolume(volumeCapacity)}`,
  disabled: inMaintenance,
});

function VehicleSection({ summary }: { summary: RouteSummary }) {
  const { candidateVehicles, changeVehicle } = useOperation();
  const { route, vehicle } = summary;

  return (
    <div className="vehicle-section">
      <div>
        <span className="muted">Veículo</span>
        <Select
          label="Veículo"
          value={vehicle.id}
          options={candidateVehicles.map(toVehicleOption)}
          onChange={(vehicleId) => changeVehicle(route.id, vehicleId)}
        />
      </div>
      <div>
        <span className="muted">Motorista</span>
        <strong>{vehicle.driver || '–'}</strong>
      </div>
      <div>
        <span className="muted">Volume</span>
        <VolumeOccupancy summary={summary} />
      </div>
      <div>
        <span className="muted">Peso</span>
        <WeightOccupancy summary={summary} />
      </div>
      <LoadNotice summary={summary} />
    </div>
  );
}

function RouteDetailPanel({ summary }: { summary: RouteSummary }) {
  const { optimizeRoutes } = useOperation();
  const { route, orders, cost, path, duration, departure, end } = summary;

  return (
    <section className="panel wide" aria-label={`Rota ${route.id}`}>
      <header className="panel__header">
        <Link className="button icon" to="/planning" aria-label="Voltar ao planejamento">
          <ArrowLeft size={16} />
        </Link>
        <h1>
          <RouteTag route={route} />
        </h1>
      </header>
      <div className="panel__list">
        <div className="metrics compact">
          <Metric label="Paradas" value={orders.length} />
          <Metric label="Custo" value={formatMoney(cost)} />
          <Metric label="Distância" value={formatKm(path.km)} />
          <Metric label={formatTimeRange(departure, end)} value={formatDuration(duration)} />
        </div>
        <VehicleSection summary={summary} />
        <div className="section-title">
          <h2>Sequência de entregas</h2>
          <ChangedTag summary={summary} />
          <button className="button small push-right" onClick={() => optimizeRoutes([summary])}>
            <Waypoints size={13} /> Otimizar
          </button>
        </div>
        <StopDragging>
          <StopList summary={summary} detailed />
        </StopDragging>
        <div className="loading-order">
          <h2>Ordem de carregamento</h2>
          <p className="muted">Da cabine para a porta: a última entrega carrega primeiro.</p>
          <CargoBar summary={summary} />
        </div>
      </div>
      <SaveBar />
    </section>
  );
}

export function RouteDetail() {
  const { routeId = '' } = useParams();
  const { summaries, isLoading, openRoute } = useOperation();
  const summary = summaries.find(({ route }) => route.id === routeId);

  const showRoute = useEffectEvent(openRoute);

  useEffect(() => {
    if (!isLoading) showRoute(routeId);
  }, [routeId, isLoading]);

  if (isLoading) return <p className="message">Carregando…</p>;
  if (!summary) return <p className="message">A rota {routeId} não foi encontrada.</p>;

  return (
    <div className="split">
      <RouteDetailPanel summary={summary} />
      <RouteMap summaries={[summary]} fitKey={routeId} />
    </div>
  );
}
