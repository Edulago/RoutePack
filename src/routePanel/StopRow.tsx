import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { formatTime, formatTimeRange, formatVolume, formatWeight } from '../domain/format';
import { isLate } from '../domain/summary';
import type { Order } from '../domain/types';
import { useOperation } from '../state/OperationProvider';
import { OrderRow } from './OrderRow';

type Props = {
  order: Order;
  number: number;
  /** Stop number in the saved plan; 0 when the stop is new on this route. */
  savedNumber: number;
  arrival: number;
  color: string;
  /** Also shows weight and time window. */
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

export function StopRow({ order, number, savedNumber, arrival, color, detailed }: Props) {
  const { unassignOrder } = useOperation();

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
          <Measure value={<ArrivalTime order={order} arrival={arrival} />} detail={formatVolume(order.volume)} />
        )
      }
      action={
        <button
          className="stop__remove"
          aria-label={`Remover ${order.customer} da rota`}
          onClick={() => unassignOrder(order.id)}
        >
          <X size={14} />
        </button>
      }
    />
  );
}
