import { useState } from 'react';
import { Link } from 'react-router-dom';
import { VolumeOccupancy } from '../components/Occupancy';
import { PageHeader, SearchField, Select, StatusTag } from '../components/ui';
import { matchesSearch } from '../domain/collections';
import { formatVolume, formatWeight } from '../domain/format';
import { countVehicles, getVehicleStatus, type VehicleStatus } from '../domain/plan';
import type { RouteSummary, Vehicle } from '../domain/types';
import { useOperation } from '../state/OperationProvider';

const STATUSES: Record<VehicleStatus, { label: string; color: string }> = {
  onRoute: { label: 'Em rota', color: '#2563eb' },
  available: { label: 'Disponível', color: '#16845b' },
  inMaintenance: { label: 'Em manutenção', color: '#697586' },
};

const STATUS_OPTIONS = [
  { value: '', label: 'Todos os status' },
  ...Object.entries(STATUSES).map(([value, { label }]) => ({ value, label })),
];

type RowProps = { vehicle: Vehicle; status: VehicleStatus; summary?: RouteSummary };

const VehicleRow = ({ vehicle, status, summary }: RowProps) => (
  <tr>
    <td>
      <strong>{vehicle.code}</strong> <span className="muted">{vehicle.type}</span>
    </td>
    <td>{vehicle.plate}</td>
    <td className="number">{formatVolume(vehicle.volumeCapacity)}</td>
    <td className="number">{formatWeight(vehicle.weightCapacity)}</td>
    <td>
      <StatusTag color={STATUSES[status].color}>{STATUSES[status].label}</StatusTag>
    </td>
    <td>{summary ? <Link to={`/routes/${summary.route.id}`}>{summary.route.id}</Link> : '–'}</td>
    <td>{summary?.route.driver ?? '–'}</td>
    <td>
      {summary ? <VolumeOccupancy summary={summary} /> : <span className="muted">Sem carga</span>}
    </td>
  </tr>
);

export function Vehicles() {
  const { vehicles, plan, summaries } = useOperation();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');

  const rows = vehicles
    .map((vehicle) => ({
      vehicle,
      status: getVehicleStatus(plan, vehicle),
      summary: summaries.find((summary) => summary.vehicle.id === vehicle.id),
    }))
    .filter(
      ({ vehicle, summary, ...row }) =>
        matchesSearch([vehicle.code, vehicle.plate, vehicle.type, summary?.route.driver ?? ''], search) &&
        (!status || row.status === status),
    );

  return (
    <>
      <PageHeader
        title="Veículos"
        subtitle={`${vehicles.length} na frota, ${countVehicles(plan, vehicles, 'available')} disponíveis`}
      />
      <div className="filters">
        <SearchField
          label="Pesquisar veículos"
          placeholder="Código, placa, tipo ou motorista"
          value={search}
          onChange={setSearch}
        />
        <Select label="Filtrar por status" value={status} options={STATUS_OPTIONS} onChange={setStatus} />
      </div>
      <div className="table-area">
        <table>
          <thead>
            <tr>
              <th>Veículo</th>
              <th>Placa</th>
              <th className="number">Capacidade (m³)</th>
              <th className="number">Capacidade (kg)</th>
              <th>Status</th>
              <th>Rota</th>
              <th>Motorista</th>
              <th>Ocupação atual</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <VehicleRow key={row.vehicle.id} {...row} />
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="message">Nenhum veículo com esses filtros.</p>}
      </div>
    </>
  );
}
