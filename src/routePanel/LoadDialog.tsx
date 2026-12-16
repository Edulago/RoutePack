import { useState } from 'react';
import { Dialog } from '../components/Dialog';
import { sumBy } from '../domain/collections';
import { formatNumber, formatPercent, formatVolume, formatWeight } from '../domain/format';
import { measureItems } from '../domain/packages';
import { getAvailable } from '../domain/partialLoad';
import type { Order, RouteSummary } from '../domain/types';
import { useOperation } from '../state/OperationProvider';

type Props = {
  /** In the route or still unassigned. */
  order: Order;
  summary: RouteSummary;
  onClose: () => void;
};

const isValid = (quantity: number, available: number) =>
  Number.isInteger(quantity) && quantity >= 0 && quantity <= available;

/** Chooses what the vehicle carries of one order. The balance goes back to "Unassigned". */
export function LoadDialog({ order, summary, onClose }: Props) {
  const { plan, versionOrders, changeLoad, assignOrder } = useOperation();
  const isInRoute = summary.orders.includes(order);
  const wholeOrder = versionOrders.find(({ orderNumber }) => orderNumber === order.orderNumber) ?? order;
  const available = getAvailable(plan, wholeOrder, order.id);
  const currentQuantities = Object.fromEntries(order.items.map(({ id, quantity }) => [id, quantity]));
  const [quantities, setQuantities] = useState<Record<string, number>>(currentQuantities);

  const items = wholeOrder.items.filter(({ id }) => available[id] > 0);
  const getQuantity = (id: string) => quantities[id] ?? 0;
  const chosen = items.map((item) => ({ ...item, quantity: getQuantity(item.id) || 0 }));
  const load = measureItems(chosen);
  const balance = measureItems(items.map((item) => ({ ...item, quantity: available[item.id] - (getQuantity(item.id) || 0) })));

  const { vehicle } = summary;
  const current = isInRoute ? order : { weight: 0, volume: 0 };
  const weightOccupancy = ((summary.weight - current.weight + load.weight) / vehicle.weightCapacity) * 100;
  const volumeOccupancy = ((summary.volume - current.volume + load.volume) / vehicle.volumeCapacity) * 100;
  const isExceeded = Math.max(weightOccupancy, volumeOccupancy) > 100.001;

  const hasInvalid = items.some(({ id }) => !isValid(getQuantity(id), available[id]));
  const isEmpty = sumBy(chosen, ({ quantity }) => quantity) === 0;

  function handleSubmit() {
    const chosenQuantities = Object.fromEntries(items.map(({ id }) => [id, getQuantity(id)]));
    if (isInRoute) changeLoad(order.id, chosenQuantities);
    else assignOrder(order.id, summary.route.id, chosenQuantities);
    onClose();
  }

  return (
    <Dialog
      title={`Carga do pedido ${order.label}`}
      subtitle={`${order.customer}, na ${summary.route.id}`}
      submitLabel={isInRoute ? 'Aplicar carga' : 'Adicionar à rota'}
      isSubmitDisabled={hasInvalid || isEmpty}
      error={isEmpty && !hasInvalid ? 'Leve ao menos uma embalagem.' : null}
      onSubmit={handleSubmit}
      onClose={onClose}
      tools={
        <button type="button" className="button" onClick={() => setQuantities(available)}>
          Levar tudo
        </button>
      }
    >
      <div className="form-table">
        <table>
          <thead>
            <tr>
              <th>Produto</th>
              <th>Embalagem</th>
              <th className="number">Disponível</th>
              <th className="number">Levar</th>
              <th className="number">Peso</th>
            </tr>
          </thead>
          <tbody>
            {items.map(({ id, productName, packageName, packageWeight }) => (
              <tr key={id}>
                <td>{productName}</td>
                <td>{packageName}</td>
                <td className="number">{available[id]}</td>
                <td className="number">
                  <input
                    type="number"
                    className="field"
                    aria-label={`Levar de ${productName}, ${packageName}`}
                    min={0}
                    max={available[id]}
                    step={1}
                    required
                    value={Number.isNaN(getQuantity(id)) ? '' : getQuantity(id)}
                    onChange={(event) => setQuantities({ ...quantities, [id]: event.target.valueAsNumber })}
                  />
                </td>
                <td className="number">{formatNumber((getQuantity(id) || 0) * packageWeight, 0)} kg</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        <strong>Neste veículo:</strong> {formatWeight(load.weight)}, {formatVolume(load.volume)}.{' '}
        <span className={isExceeded ? 'text-exceeded' : 'muted'}>
          {vehicle.code} fica com {formatPercent(weightOccupancy)} do peso e {formatPercent(volumeOccupancy)} do volume
        </span>
      </p>
      <p>
        <strong>Saldo:</strong>{' '}
        {balance.weight > 0 ? `${formatWeight(balance.weight)} voltam para não alocados` : 'nenhum, o pedido vai inteiro'}
      </p>
    </Dialog>
  );
}
