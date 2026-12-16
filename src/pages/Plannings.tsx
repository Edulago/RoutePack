import { Pencil, Plus, RefreshCw } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ApproveButton } from '../components/ApproveButton';
import { useSubmit } from '../components/form';
import { PageHeader, StatusTag } from '../components/ui';
import { formatDate, formatDuration, formatKm, formatMoney, pluralize } from '../domain/format';
import type { Planning, PlanVersion } from '../domain/types';
import { useOperation } from '../state/OperationProvider';
import { useVersionTotals, type VersionTotals } from '../state/useVersionTotals';

const SOURCES: Record<PlanVersion['source'], string> = { optimization: 'Otimização', manual: 'Ajuste manual' };

type RowProps = { planning: Planning; version: PlanVersion; totals?: VersionTotals };

function VersionRow({ planning, version, totals }: RowProps) {
  const { planning: openPlanning, versionNumber, changedRouteIds, openVersion } = useOperation();
  const navigate = useNavigate();
  const isOpen = openPlanning?.id === planning.id && versionNumber === version.number;
  const hasChanges = changedRouteIds.length > 0;

  function open() {
    if (!isOpen) openVersion(planning.id, version.number);
    navigate('/planning');
  }

  return (
    <tr>
      <td>
        <strong>Versão {version.number}</strong>
      </td>
      <td>{SOURCES[version.source]}</td>
      <td>
        {totals && (
          <StatusTag color={totals.unassigned ? '#d99a28' : '#16845b'}>
            {totals.unassigned ? `Parcial, ${totals.unassigned} sem rota` : 'Completa'}
          </StatusTag>
        )}
      </td>
      <td className="number">{totals?.routes}</td>
      <td className="number">{totals && formatKm(totals.km)}</td>
      <td className="number">{totals && formatDuration(totals.duration)}</td>
      <td className="number">
        <strong>{totals && formatMoney(totals.cost)}</strong>
      </td>
      <td>
        {totals && (
          <ApproveButton planningId={planning.id} version={version} unassignedCount={totals.unassigned} />
        )}
      </td>
      <td className="number">
        <button
          className="button small"
          disabled={hasChanges && !isOpen}
          title={hasChanges && !isOpen ? 'Salve ou descarte as alterações antes de abrir outra versão' : undefined}
          onClick={open}
        >
          Abrir
        </button>
      </td>
    </tr>
  );
}

function PlanningSection({ planning }: { planning: Planning }) {
  const { optimizePlanning, changedRouteIds } = useOperation();
  const { isBusy, error, submit } = useSubmit();
  const totals = useVersionTotals(planning);

  return (
    <section className="planning-section">
      <header>
        <h2>{planning.name}</h2>
        <span className="muted">
          {formatDate(planning.date)}, {pluralize(planning.orderNumbers.length, 'pedido')},{' '}
          {pluralize(planning.vehicleIds.length, 'veículo')}
        </span>
        {error && <span className="form-error">{error}</span>}
        <Link className="button small push-right" to={`/plannings/${planning.id}`}>
          <Pencil size={13} /> Pedidos e veículos
        </Link>
        <button
          className="button small"
          disabled={isBusy || changedRouteIds.length > 0}
          onClick={() => submit(() => optimizePlanning(planning.id))}
        >
          <RefreshCw size={13} /> {isBusy ? 'Otimizando…' : 'Otimizar de novo'}
        </button>
      </header>
      {planning.versions.length ? (
        <div className="scroll-area">
          <table>
            <thead>
              <tr>
                <th>Versão</th>
                <th>Origem</th>
                <th>Situação</th>
                <th className="number">Rotas</th>
                <th className="number">Distância</th>
                <th className="number">Tempo</th>
                <th className="number">Custo</th>
                <th>Aprovação</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {planning.versions
                .map((version, index) => (
                  <VersionRow key={version.number} planning={planning} version={version} totals={totals[index]} />
                ))
                .toReversed()}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="message">Sem versões. Nenhum pedido coube nos veículos escolhidos.</p>
      )}
    </section>
  );
}

export function Plannings() {
  const { plannings } = useOperation();

  return (
    <>
      <PageHeader title="Planejamentos" subtitle="Cada otimização ou ajuste salvo vira uma versão">
        <Link className="button primary" to="/plannings/new">
          <Plus size={14} /> Novo planejamento
        </Link>
      </PageHeader>
      <div className="scroll-area">
        {plannings.toReversed().map((planning) => (
          <PlanningSection key={planning.id} planning={planning} />
        ))}
      </div>
    </>
  );
}
