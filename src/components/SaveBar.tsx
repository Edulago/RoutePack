import { describeExcess } from '../domain/alerts';
import { formatKmDifference } from '../domain/format';
import { calculateTotals } from '../domain/summary';
import { useOperation } from '../state/OperationProvider';

/** Shown on every page while there are unsaved changes. */
export function SaveBar() {
  const { changedRouteIds, summaries, savedSummaries, save, discard } = useOperation();
  if (!changedRouteIds.length) return null;

  const difference = calculateTotals(summaries).km - calculateTotals(savedSummaries).km;

  const exceeded = summaries.find(({ level }) => level === 'exceeded');

  return (
    <div className="save-bar">
      <div>
        <strong>Alterações em {changedRouteIds.join(', ')}</strong>
        {exceeded ? (
          <span className="text-exceeded">
            {exceeded.route.id}: {describeExcess(exceeded)}. Ajuste para salvar
          </span>
        ) : (
          <span className="muted">{formatKmDifference(difference)} no total</span>
        )}
      </div>
      <button className="button" onClick={discard}>
        Descartar
      </button>
      <button className="button primary" disabled={Boolean(exceeded)} onClick={save}>
        Salvar
      </button>
    </div>
  );
}
