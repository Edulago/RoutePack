import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FormField, useSubmit } from '../components/form';
import { PageHeader } from '../components/ui';
import { sumBy } from '../domain/collections';
import { formatMoney, formatNumber, formatVolume, formatWeight, pluralize } from '../domain/format';
import { describePackages } from '../domain/packages';
import type { Order, Planning, Vehicle } from '../domain/types';
import { useOperation } from '../state/OperationProvider';

type SelectionProps = { selected: string[]; onChange: (selected: string[]) => void };

const toggle = (selected: string[], id: string) =>
  selected.includes(id) ? selected.filter((other) => other !== id) : [...selected, id];

function SelectAll({ ids, selected, onChange, label }: SelectionProps & { ids: string[]; label: string }) {
  const isAll = ids.length > 0 && ids.every((id) => selected.includes(id));
  return <input type="checkbox" aria-label={label} checked={isAll} onChange={() => onChange(isAll ? [] : ids)} />;
}

function OrdersTable({ orders, selected, onChange }: SelectionProps & { orders: Order[] }) {
  return (
    <div className="form-table">
      <table>
        <thead>
          <tr>
            <th>
              <SelectAll
                ids={orders.map(({ orderNumber }) => orderNumber)}
                selected={selected}
                onChange={onChange}
                label="Selecionar todos os pedidos"
              />
            </th>
            <th>Pedido</th>
            <th>Cliente</th>
            <th>Bairro</th>
            <th>Embalagens</th>
            <th className="number">Peso</th>
            <th className="number">Volume</th>
          </tr>
        </thead>
        <tbody>
          {orders.map(({ orderNumber, customer, district, items, weight, volume }) => (
            <tr key={orderNumber}>
              <td>
                <input
                  type="checkbox"
                  aria-label={`Pedido ${orderNumber}, ${customer}`}
                  checked={selected.includes(orderNumber)}
                  onChange={() => onChange(toggle(selected, orderNumber))}
                />
              </td>
              <td>{orderNumber}</td>
              <td>{customer}</td>
              <td>{district}</td>
              <td>{describePackages(items)}</td>
              <td className="number">{formatWeight(weight)}</td>
              <td className="number">{formatVolume(volume)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function VehiclesTable({ vehicles, selected, onChange }: SelectionProps & { vehicles: Vehicle[] }) {
  return (
    <div className="form-table">
      <table>
        <thead>
          <tr>
            <th>
              <SelectAll
                ids={vehicles.filter(({ inMaintenance }) => !inMaintenance).map(({ id }) => id)}
                selected={selected}
                onChange={onChange}
                label="Selecionar todos os veículos"
              />
            </th>
            <th>Veículo</th>
            <th>Placa</th>
            <th className="number">Peso</th>
            <th className="number">Volume</th>
            <th className="number">Custo por km</th>
          </tr>
        </thead>
        <tbody>
          {vehicles.map(({ id, code, type, plate, weightCapacity, volumeCapacity, costPerKm, inMaintenance }) => (
            <tr key={id}>
              <td>
                <input
                  type="checkbox"
                  aria-label={`Veículo ${code}`}
                  disabled={inMaintenance}
                  checked={selected.includes(id)}
                  onChange={() => onChange(toggle(selected, id))}
                />
              </td>
              <td>
                {code} <span className="muted">{inMaintenance ? `${type}, em manutenção` : type}</span>
              </td>
              <td>{plate}</td>
              <td className="number">{formatWeight(weightCapacity)}</td>
              <td className="number">{formatVolume(volumeCapacity)}</td>
              <td className="number">{formatMoney(costPerKm)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Creates a planning, or changes the orders and vehicles of `planning`. */
function Form({ planning }: { planning?: Planning }) {
  const { catalogOrders, vehicles, savePlanning, changedRouteIds } = useOperation();
  const { isBusy, error, submit } = useSubmit();
  const navigate = useNavigate();
  const [name, setName] = useState(planning?.name ?? '');
  const [date, setDate] = useState(planning?.date ?? '');
  const [orderNumbers, setOrderNumbers] = useState(planning?.orderNumbers ?? []);
  const [vehicleIds, setVehicleIds] = useState(planning?.vehicleIds ?? []);

  const releasedOrders = catalogOrders.filter(({ onHold, isCancelled }) => !onHold && !isCancelled);
  const chosenOrders = releasedOrders.filter(({ orderNumber }) => orderNumbers.includes(orderNumber));
  const chosenVehicles = vehicles.filter(({ id, inMaintenance }) => vehicleIds.includes(id) && !inMaintenance);
  const weight = sumBy(chosenOrders, (order) => order.weight);
  const volume = sumBy(chosenOrders, (order) => order.volume);
  const weightCapacity = sumBy(chosenVehicles, (vehicle) => vehicle.weightCapacity);
  const volumeCapacity = sumBy(chosenVehicles, (vehicle) => vehicle.volumeCapacity);

  const tooBig = chosenVehicles.length
    ? chosenOrders.filter((order) =>
        chosenVehicles.every(
          (vehicle) => order.weight > vehicle.weightCapacity || order.volume > vehicle.volumeCapacity,
        ),
      )
    : [];

  // Optimizing opens the new version, which would throw away what was not saved in the current one.
  const hasChanges = changedRouteIds.length > 0;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    submit(
      () =>
        savePlanning(planning?.id ?? null, {
          name: name.trim(),
          date,
          orderNumbers: chosenOrders.map(({ orderNumber }) => orderNumber),
          vehicleIds: chosenVehicles.map(({ id }) => id),
        }),
      () => navigate('/planning'),
    );
  }

  return (
    <>
      <PageHeader
        title={planning ? planning.name : 'Novo planejamento'}
        subtitle="Escolha os pedidos a atender e os veículos que podem ser usados"
      />
      <form id="planning-form" className="form" onSubmit={handleSubmit}>
        <section className="form-section">
          <div className="form-grid">
            <FormField label="Nome" wide>
              <input
                className="field"
                required
                placeholder="Entregas de quinta"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </FormField>
            <FormField label="Data">
              <input
                type="date"
                className="field"
                required
                value={date}
                onChange={(event) => setDate(event.target.value)}
              />
            </FormField>
          </div>
        </section>
        <section className="form-section">
          <h2>Pedidos</h2>
          <OrdersTable orders={releasedOrders} selected={orderNumbers} onChange={setOrderNumbers} />
        </section>
        <section className="form-section">
          <h2>Veículos</h2>
          <VehiclesTable vehicles={vehicles} selected={vehicleIds} onChange={setVehicleIds} />
        </section>
      </form>
      <div className="form-bar">
        <span>
          <strong>{pluralize(chosenOrders.length, 'pedido')}</strong>
          <span className="muted block">
            {formatNumber(weight, 0)} de {formatWeight(weightCapacity)}, {formatNumber(volume)} de{' '}
            {formatVolume(volumeCapacity)}
          </span>
        </span>
        {error || hasChanges ? (
          <span className="form-error">{error ?? 'Salve ou descarte as alterações das rotas antes de otimizar'}</span>
        ) : (
          tooBig.length > 0 && (
            <span className="text-low">
              {tooBig.map(({ orderNumber }) => orderNumber).join(', ')} não cabe inteiro em nenhum veículo. Fica em não
              alocados para você dividir a carga.
            </span>
          )
        )}
        <div className="push-right">
          <Link className="button" to="/plannings">
            Cancelar
          </Link>
          <button
            className="button primary"
            form="planning-form"
            disabled={isBusy || hasChanges || !chosenOrders.length || !chosenVehicles.length}
          >
            {isBusy ? 'Otimizando…' : 'Executar otimização'}
          </button>
        </div>
      </div>
    </>
  );
}

/** `/plannings/new` or `/plannings/P1`. */
export function PlanningForm() {
  const { planningId } = useParams();
  const { plannings, isLoading } = useOperation();
  const planning = plannings.find(({ id }) => id === planningId);

  if (isLoading) return <p className="message">Carregando…</p>;
  if (planningId && !planning) return <p className="message">Este planejamento não foi encontrado.</p>;
  return <Form key={planningId} planning={planning} />;
}
