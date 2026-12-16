import { useState } from 'react';
import { formatVolume } from '../domain/format';
import { getVolume } from '../domain/packages';
import type { Vehicle } from '../domain/types';
import type { VehicleDraft } from '../services/contracts';
import { useOperation } from '../state/OperationProvider';
import { Dialog } from './Dialog';
import { FormField, useSubmit } from './form';

const EMPTY: VehicleDraft = {
  code: '',
  type: '',
  plate: '',
  driver: '',
  length: NaN,
  width: NaN,
  height: NaN,
  weightCapacity: NaN,
  costPerKm: NaN,
  inMaintenance: false,
};

type TextField = 'code' | 'plate' | 'type' | 'driver';
type NumberField = 'weightCapacity' | 'costPerKm' | 'length' | 'width' | 'height';

const TEXTS: { field: TextField; label: string; isOptional?: boolean }[] = [
  { field: 'code', label: 'Código' },
  { field: 'plate', label: 'Placa' },
  { field: 'type', label: 'Tipo' },
  { field: 'driver', label: 'Motorista (opcional)', isOptional: true },
];

const NUMBERS: { field: NumberField; label: string }[] = [
  { field: 'weightCapacity', label: 'Capacidade (kg)' },
  { field: 'costPerKm', label: 'Custo por km (R$)' },
  { field: 'length', label: 'Comprimento interno (m)' },
  { field: 'width', label: 'Largura interna (m)' },
  { field: 'height', label: 'Altura interna (m)' },
];

/** Without `vehicle` it creates one. */
export function VehicleDialog({ vehicle, onClose }: { vehicle?: Vehicle; onClose: () => void }) {
  const { saveVehicle } = useOperation();
  const { isBusy, error, submit } = useSubmit();
  const [draft, setDraft] = useState<VehicleDraft>(vehicle ?? EMPTY);
  const volume = getVolume(draft);

  return (
    <Dialog
      title={vehicle ? `Editar ${vehicle.code}` : 'Novo veículo'}
      subtitle={vehicle && 'As rotas já calculadas não mudam'}
      submitLabel={vehicle ? 'Salvar' : 'Cadastrar'}
      isSubmitDisabled={isBusy}
      error={error}
      onSubmit={() => submit(() => saveVehicle(vehicle?.id ?? null, draft), onClose)}
      onClose={onClose}
    >
      <div className="form-grid">
        {TEXTS.map(({ field, label, isOptional }) => (
          <FormField key={field} label={label}>
            <input
              className="field"
              required={!isOptional}
              value={draft[field]}
              onChange={(event) => setDraft({ ...draft, [field]: event.target.value })}
            />
          </FormField>
        ))}
        {NUMBERS.map(({ field, label }) => (
          <FormField key={field} label={label}>
            <input
              type="number"
              className="field"
              required
              min={0.01}
              step="any"
              value={Number.isNaN(draft[field]) ? '' : draft[field]}
              onChange={(event) => setDraft({ ...draft, [field]: event.target.valueAsNumber })}
            />
          </FormField>
        ))}
      </div>
      <p className="muted">Volume útil calculado: {Number.isNaN(volume) ? '–' : formatVolume(volume)}</p>
      <label className="inline-group">
        <input
          type="checkbox"
          checked={draft.inMaintenance}
          onChange={(event) => setDraft({ ...draft, inMaintenance: event.target.checked })}
        />
        Em manutenção, fora das próximas otimizações
      </label>
    </Dialog>
  );
}
