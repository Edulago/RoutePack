import { formatVolume } from '../domain/format';
import type { RouteSummary } from '../domain/types';

const MINIMUM_WIDTH_FOR_NUMBER = 5;

/** From the cab to the door: the last delivery is loaded first. The line marks the capacity. */
export function CargoBar({ summary }: { summary: RouteSummary }) {
  const { orders, vehicle, volume, route } = summary;
  const total = Math.max(vehicle.volumeCapacity, volume);
  const toPercent = (value: number) => (value / total) * 100;
  const blocks = orders.map((order, index) => ({ order, stop: index + 1 })).toReversed();

  return (
    <div className="cargo">
      {blocks.map(({ order, stop }) => {
        const width = toPercent(order.volume);
        return (
          <span
            key={order.id}
            className="cargo__block"
            style={{ width: `${width}%`, background: route.color }}
            title={`Parada ${stop}: ${order.customer}, ${formatVolume(order.volume)}`}
          >
            {width > MINIMUM_WIDTH_FOR_NUMBER && stop}
          </span>
        );
      })}
      <span className="cargo__limit" style={{ left: `${toPercent(vehicle.volumeCapacity)}%` }} />
    </div>
  );
}
