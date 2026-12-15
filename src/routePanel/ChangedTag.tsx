import { formatKmDifference } from '../domain/format';
import type { RouteSummary } from '../domain/types';
import { useOperation } from '../state/OperationProvider';

/** Shows how much the route grew or shrank compared with the saved plan. */
export function ChangedTag({ summary }: { summary: RouteSummary }) {
  const { changedRouteIds, savedSummaries } = useOperation();
  const { route, path } = summary;
  if (!changedRouteIds.includes(route.id)) return null;

  const saved = savedSummaries.find((other) => other.route.id === route.id);
  return <span className="changed-tag">Alterada · {formatKmDifference(path.km - (saved?.path.km ?? 0))}</span>;
}
