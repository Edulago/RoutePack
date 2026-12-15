import { Waypoints } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader, RouteTag } from '../components/ui';
import { sumBy } from '../domain/collections';
import { formatDate, formatDuration, formatKm, formatNumber, formatPercent } from '../domain/format';
import { calculateTotals } from '../domain/summary';
import { useOperation } from '../state/OperationProvider';
import { useOptimizedKm } from '../state/useOptimizedKm';

const VISIBLE_SAVING_KM = 0.05;

const formatSaving = (km: number) => (km < VISIBLE_SAVING_KM ? '–' : `−${formatKm(km)}`);
const formatRatio = (value: number, divisor: number, decimals = 1) =>
  divisor ? formatNumber(value / divisor, decimals) : '–';

export function Reports() {
  const { date, summaries, optimizeRoutes } = useOperation();
  const optimizedKm = useOptimizedKm();
  const totals = calculateTotals(summaries);

  const rows = summaries.map((summary) => {
    const km = summary.path.km;
    const optimized = optimizedKm[summary.route.id] ?? km;
    return { ...summary, km, optimized, saving: Math.max(0, km - optimized) };
  });

  return (
    <>
      <PageHeader title="Relatórios" subtitle={`Eficiência das rotas em ${formatDate(date)}`}>
        <button className="button" onClick={() => optimizeRoutes(summaries)}>
          <Waypoints size={14} /> Aplicar sequências otimizadas
        </button>
      </PageHeader>
      <div className="scroll-area">
        <table>
          <thead>
            <tr>
              <th>Rota</th>
              <th className="number">Paradas</th>
              <th className="number">Ocupação</th>
              <th className="number">Tempo</th>
              <th className="number">Km atual</th>
              <th className="number">Km otimizado</th>
              <th className="number">Economia</th>
              <th className="number">Km por parada</th>
              <th className="number">m³ por km</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ route, orders, volumeOccupancy, duration, volume, km, optimized, saving }) => (
              <tr key={route.id}>
                <td>
                  <Link to={`/routes/${route.id}`}>
                    <RouteTag route={route} />
                  </Link>
                </td>
                <td className="number">{orders.length}</td>
                <td className="number">{formatPercent(volumeOccupancy)}</td>
                <td className="number">{formatDuration(duration)}</td>
                <td className="number">{formatKm(km)}</td>
                <td className="number">{formatKm(optimized)}</td>
                <td className="number text-ok">{formatSaving(saving)}</td>
                <td className="number">{formatRatio(km, orders.length)}</td>
                <td className="number">{formatRatio(volume, km, 2)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td>Total</td>
              <td className="number">{totals.stops}</td>
              <td className="number">{formatPercent(totals.occupancy)}</td>
              <td className="number">{formatDuration(totals.duration)}</td>
              <td className="number">{formatKm(totals.km)}</td>
              <td className="number">{formatKm(sumBy(rows, ({ optimized }) => optimized))}</td>
              <td className="number">{formatSaving(sumBy(rows, ({ saving }) => saving))}</td>
              <td className="number">{formatRatio(totals.km, totals.stops)}</td>
              <td className="number">{formatRatio(totals.volume, totals.km, 2)}</td>
            </tr>
          </tfoot>
        </table>
        <p className="message">
          A sequência otimizada reduz a distância e evita chegadas fora da janela do cliente. É uma heurística:
          encontra uma boa ordem, sem garantir a melhor possível.
        </p>
      </div>
    </>
  );
}
