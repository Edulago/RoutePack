import { TriangleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { WeightOccupancy } from '../components/Occupancy';
import { Metric, PageHeader, RouteTag } from '../components/ui';
import { listAlerts, type Alert } from '../domain/alerts';
import { formatDate, formatKm, formatMoney, formatNumber, formatPercent, formatTimeRange, formatWeight } from '../domain/format';
import { countVehicles } from '../domain/plan';
import { calculateTotals } from '../domain/summary';
import type { Order, RouteSummary } from '../domain/types';
import { useOperation } from '../state/OperationProvider';

const isWaiting = ({ onHold, isCancelled }: Order) => onHold && !isCancelled;

function DayMetrics() {
  const { catalogOrders, planningOrders, vehicles, plan, summaries, unassignedOrders } = useOperation();
  const totals = calculateTotals(summaries);
  const onHoldCount = catalogOrders.filter(isWaiting).length;

  return (
    <div className="metrics">
      <Metric
        label="Pedidos do planejamento"
        value={planningOrders.length}
        detail={`${totals.stops} em rota, ${unassignedOrders.length} sem rota, ${onHoldCount} em espera`}
      />
      <Metric label="Rotas planejadas" value={totals.routes} detail={`${formatKm(totals.km)}, ${formatMoney(totals.cost)}`} />
      <Metric
        label="Veículos disponíveis"
        value={countVehicles(plan, vehicles, 'available')}
        unit={`de ${vehicles.length}`}
        detail={`${totals.routes} em rota, ${countVehicles(plan, vehicles, 'inMaintenance')} em manutenção`}
      />
      <Metric
        label="Volume planejado"
        value={formatNumber(totals.volume)}
        unit="m³"
        detail={formatWeight(totals.weight)}
      />
      <Metric
        label="Ocupação volumétrica"
        value={formatPercent(totals.occupancy)}
        detail={`de ${formatNumber(totals.capacity)} m³ nos veículos em rota`}
      />
    </div>
  );
}

const RouteRow = ({ summary }: { summary: RouteSummary }) => {
  const { route, vehicle, orders, path, departure, end } = summary;
  return (
    <tr>
      <td>
        <Link to={`/routes/${route.id}`}>
          <RouteTag route={route} />
        </Link>
      </td>
      <td>
        {vehicle.code} {vehicle.type}
        <span className="muted block">{vehicle.driver}</span>
      </td>
      <td className="number">{orders.length}</td>
      <td>
        <WeightOccupancy summary={summary} />
      </td>
      <td className="number">{formatKm(path.km)}</td>
      <td className="number">{formatTimeRange(departure, end)}</td>
    </tr>
  );
};

function RoutesTable() {
  const { summaries } = useOperation();

  return (
    <table>
      <thead>
        <tr>
          <th>Rota</th>
          <th>Veículo e motorista</th>
          <th className="number">Paradas</th>
          <th>Ocupação</th>
          <th className="number">Distância</th>
          <th className="number">Horário</th>
        </tr>
      </thead>
      <tbody>
        {summaries.map((summary) => (
          <RouteRow key={summary.route.id} summary={summary} />
        ))}
      </tbody>
    </table>
  );
}

const AlertItem = ({ alert }: { alert: Alert }) => (
  <li>
    <TriangleAlert size={16} className={`icon-${alert.severity}`} />
    <div>
      <strong>{alert.title}</strong>
      <span className="muted block">{alert.detail}</span>
    </div>
    <Link className="button small push-right" to={alert.link}>
      {alert.action}
    </Link>
  </li>
);

export function Overview() {
  const { planning, date, catalogOrders, summaries, unassignedOrders, isLoading } = useOperation();
  const alerts = listAlerts(summaries, unassignedOrders, catalogOrders.filter(isWaiting));

  if (isLoading) return <p className="message">Carregando…</p>;

  return (
    <>
      <PageHeader title="Visão geral" subtitle={`${planning?.name} em ${formatDate(date)}`}>
        <Link className="button primary" to="/planning">
          Abrir planejamento
        </Link>
      </PageHeader>
      <DayMetrics />
      <div className="overview">
        <section>
          <h2>Rotas planejadas</h2>
          <RoutesTable />
        </section>
        <section>
          <h2>Exigem atenção ({alerts.length})</h2>
          <ul className="alerts">
            {alerts.map((alert) => (
              <AlertItem key={alert.title} alert={alert} />
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
