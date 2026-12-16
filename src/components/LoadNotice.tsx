import { CircleAlert, TriangleAlert } from 'lucide-react';
import { describeExcess } from '../domain/alerts';
import { formatVolume, formatWeight } from '../domain/format';
import type { RouteSummary } from '../domain/types';

/** Renders nothing when the load is fine. */
export function LoadNotice({ summary }: { summary: RouteSummary }) {
  if (summary.level === 'exceeded') {
    return (
      <span className="notice text-exceeded">
        <TriangleAlert size={13} /> {describeExcess(summary)}
      </span>
    );
  }
  if (summary.level === 'low') {
    const { vehicle, volume, weight } = summary;
    return (
      <span className="notice text-low">
        <CircleAlert size={13} /> Baixa ocupação, sobram {formatWeight(vehicle.weightCapacity - weight)} e{' '}
        {formatVolume(vehicle.volumeCapacity - volume)}
      </span>
    );
  }
  return null;
}
