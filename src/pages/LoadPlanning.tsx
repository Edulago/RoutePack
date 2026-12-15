import { Link } from 'react-router-dom';
import { CargoBar } from '../components/CargoBar';
import { VolumeOccupancy, WeightOccupancy } from '../components/Occupancy';
import { PageHeader, RouteTag } from '../components/ui';
import { sumBy } from '../domain/collections';
import { formatNumber, formatPercent, formatVolume } from '../domain/format';
import { calculateTotals } from '../domain/summary';
import type { LoadLevel, RouteSummary } from '../domain/types';
import { useOperation } from '../state/OperationProvider';

const LEVEL_LABELS: Record<LoadLevel, string> = {
  ok: 'Adequada',
  low: 'Baixa ocupação',
  exceeded: 'Capacidade excedida',
};

const LoadRow = ({ summary }: { summary: RouteSummary }) => {
  const { route, vehicle, orders, volume, level } = summary;
  return (
    <tr>
      <td>
        <Link to={`/planning?route=${route.id}`}>
          <RouteTag route={route} />
        </Link>
      </td>
      <td>
        {vehicle.code} <span className="muted">{vehicle.type}</span>
      </td>
      <td className="number">{orders.length}</td>
      <td>
        <VolumeOccupancy summary={summary} />
      </td>
      <td>
        <WeightOccupancy summary={summary} />
      </td>
      <td className="number">{formatVolume(vehicle.volumeCapacity - volume)}</td>
      <td className={`text-${level}`}>{LEVEL_LABELS[level]}</td>
    </tr>
  );
};

export function LoadPlanning() {
  const { summaries, unassignedOrders } = useOperation();
  const totals = calculateTotals(summaries);
  const unassignedVolume = sumBy(unassignedOrders, (order) => order.volume);

  return (
    <>
      <PageHeader
        title="Cubagem"
        subtitle={`${formatVolume(totals.volume)} de ${formatVolume(totals.capacity)}, ${formatPercent(totals.occupancy)} ocupado. Faltam alocar ${formatVolume(unassignedVolume)}.`}
      />
      <div className="scroll-area">
        <table>
          <thead>
            <tr>
              <th>Rota</th>
              <th>Veículo</th>
              <th className="number">Paradas</th>
              <th>Volume</th>
              <th>Peso</th>
              <th className="number">Espaço livre</th>
              <th>Situação</th>
            </tr>
          </thead>
          <tbody>
            {summaries.map((summary) => (
              <LoadRow key={summary.route.id} summary={summary} />
            ))}
          </tbody>
        </table>
        <section className="cargo-section">
          <h2>Composição da carga</h2>
          <p className="muted">
            Da cabine para a porta, em ordem de carregamento. O número é a parada em que o volume desce. A linha
            marca a capacidade do veículo.
          </p>
          {summaries.map((summary) => (
            <div key={summary.route.id} className="cargo-section__row">
              <RouteTag route={summary.route} />
              <CargoBar summary={summary} />
              <span className={`text-${summary.level}`}>
                {formatNumber(summary.volume)} de {formatVolume(summary.vehicle.volumeCapacity)}
              </span>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
