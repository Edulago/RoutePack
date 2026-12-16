import { PackageOpen, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { formatTime, formatTimeRange, formatVolume, formatWeight } from '../domain/format';
import { isLate } from '../domain/summary';
import { describePackages } from '../domain/packages';
import type { Order, RouteSummary } from '../domain/types';
import { useOperation } from '../state/OperationProvider';
import { LoadDialog } from './LoadDialog';
import { OrderRow } from './OrderRow';

type Props = {
  order: Order;
  summary: RouteSummary;
  number: number;
  /** Stop number in the saved plan; 0 when the stop is new on this route. */
  savedNumber: number;
  arrival: number;
  color: string;
  /** Also shows weight, time window and packages. */
  detailed?: boolean;
};

const Measure = ({ value, detail }: { value: ReactNode; detail: string }) => (
  <span className="stop__measure">
    {value}
    <span className="muted">{detail}</span>
  </span>
);

const ArrivalTime = ({ order, arrival }: Pick<Props, 'order' | 'arrival'>) => (
  <strong className={isLate(order, arrival) ? 'text-exceeded' : ''}>{formatTime(arrival)}</strong>
);

function DetailedMeasures({ order, arrival }: Pick<Props, 'order' | 'arrival'>) {
  const timeWindow = formatTimeRange(order.windowStart, order.windowEnd);
  return (
    <>
      <Measure value={formatVolume(order.volume)} detail={formatWeight(order.weight)} />
      <Measure value={<ArrivalTime order={order} arrival={arrival} />} detail={timeWindow} />
    </>
  );
}

function ChangeTag({ number, savedNumber }: Pick<Props, 'number' | 'savedNumber'>) {
  if (number === savedNumber) return null;
  return <span className="stop__change">{savedNumber ? `era ${savedNumber}` : 'nova'}</span>;
}

export function StopRow({ order, summary, number, savedNumber, arrival, color, detailed }: Props) {
  const { unassignOrder } = useOperation();
  const [isEditingLoad, setIsEditingLoad] = useState(false);

  return (
    <OrderRow
      order={order}
      badge={
        <span className="stop__number" style={{ background: color }}>
          {number}
        </span>
      }
      tag={<ChangeTag number={number} savedNumber={savedNumber} />}
      measures={
        detailed ? (
          <DetailedMeasures order={order} arrival={arrival} />
        ) : (
          <Measure value={<ArrivalTime order={order} arrival={arrival} />} detail={formatWeight(order.weight)} />
        )
      }
      detail={detailed && describePackages(order.items)}
      action={
        <>
          {detailed && (
            <button
              className="stop__edit"
              title="Editar carga"
              aria-label={`Editar carga de ${order.customer}`}
              onClick={() => setIsEditingLoad(true)}
            >
              <PackageOpen size={14} />
            </button>
          )}
          <button
            className="stop__remove"
            aria-label={`Remover ${order.customer} da rota`}
            onClick={() => unassignOrder(order.id)}
          >
            <X size={14} />
          </button>
          {isEditingLoad && <LoadDialog order={order} summary={summary} onClose={() => setIsEditingLoad(false)} />}
        </>
      }
    />
  );
}
