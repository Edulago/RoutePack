import { formatNumber, formatPercent } from '../domain/format';
import type { LoadLevel, RouteSummary } from '../domain/types';

type Props = { summary: RouteSummary };

/** Without `level` the bar is neutral. */
export const ProgressBar = ({ percent, level = '' }: { percent: number; level?: LoadLevel | '' }) => (
  <span className="progress">
    <span className={`progress__fill ${level}`} style={{ width: `${Math.min(percent, 100)}%` }} />
  </span>
);

export const VolumeOccupancy = ({ summary: { volume, vehicle, volumeOccupancy, level } }: Props) => (
  <span className="occupancy">
    <ProgressBar percent={volumeOccupancy} level={level} />
    <strong className={`text-${level}`}>{formatPercent(volumeOccupancy)}</strong>
    <span className="muted">
      {formatNumber(volume)} / {formatNumber(vehicle.volumeCapacity)} m³
    </span>
  </span>
);

export const WeightOccupancy = ({ summary: { weight, vehicle, weightOccupancy } }: Props) => (
  <span className="occupancy">
    <ProgressBar percent={weightOccupancy} />
    <strong>{formatPercent(weightOccupancy)}</strong>
    <span className="muted">
      {formatNumber(weight, 0)} / {formatNumber(vehicle.weightCapacity, 0)} kg
    </span>
  </span>
);
