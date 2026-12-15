import { formatKmDifference } from '../domain/format';
import { calculateTotals } from '../domain/summary';
import { useOperation } from '../state/OperationProvider';

/** Shown on every page while there are unsaved changes. */
export function SaveBar() {
  const { changedRouteIds, summaries, savedSummaries, save, discard } = useOperation();
  if (!changedRouteIds.length) return null;

  const difference = calculateTotals(summaries).km - calculateTotals(savedSummaries).km;

  return (
    <div className="save-bar">
      <div>
        <strong>Alterações em {changedRouteIds.join(', ')}</strong>
        <span className="muted">{formatKmDifference(difference)} no total</span>
      </div>
      <button className="button" onClick={discard}>
        Descartar
      </button>
      <button className="button primary" onClick={save}>
        Salvar
      </button>
    </div>
  );
}
