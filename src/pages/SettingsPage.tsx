import { useState, type FocusEvent, type FormEvent, type ReactNode } from 'react';
import { DistrictSelect } from '../components/DistrictSelect';
import { FormField, useSubmit } from '../components/form';
import { Dialog } from '../components/Dialog';
import { PageHeader } from '../components/ui';
import { formatTime, parseTime } from '../domain/format';
import type { Depot } from '../domain/types';
import { useOperation } from '../state/OperationProvider';

type FieldProps = { label: string; hint: string; children: ReactNode };

const SettingField = ({ label, hint, children }: FieldProps) => (
  <label className="setting">
    <span>
      <strong>{label}</strong>
      <span className="muted block">{hint}</span>
    </span>
    {children}
  </label>
);

type NumberInputProps = { value: number; min: number; max: number; onChange: (value: number) => void };

/**
 * Applies the value when the user leaves the field, so half-typed numbers are never used.
 * An invalid value goes back to the last valid one.
 */
function NumberInput({ value, min, max, onChange }: NumberInputProps) {
  function handleBlur({ target }: FocusEvent<HTMLInputElement>) {
    if (target.value && target.validity.valid) onChange(target.valueAsNumber);
    else target.value = String(value);
  }
  return <input type="number" className="field" min={min} max={max} defaultValue={value} onBlur={handleBlur} />;
}

/** Where every route starts and ends. Old versions keep the depot they were calculated with. */
function DepotForm({ depot }: { depot: Depot }) {
  const { updateDepot } = useOperation();
  const { isBusy, error, submit } = useSubmit();
  const [draft, setDraft] = useState({ name: depot.name, address: depot.address, district: depot.district });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    submit(() => updateDepot(draft));
  }

  return (
    <form className="settings-form" onSubmit={handleSubmit}>
      <h2>Depósito</h2>
      <div className="form-grid">
        <FormField label="Nome">
          <input
            className="field"
            required
            value={draft.name}
            onChange={(event) => setDraft({ ...draft, name: event.target.value })}
          />
        </FormField>
        <FormField label="Endereço">
          <input
            className="field"
            required
            value={draft.address}
            onChange={(event) => setDraft({ ...draft, address: event.target.value })}
          />
        </FormField>
        <FormField label="Bairro" as="div">
          <DistrictSelect value={draft.district} onChange={(district) => setDraft({ ...draft, district })} />
        </FormField>
      </div>
      {error && <p className="form-error">{error}</p>}
      <button className="button" disabled={isBusy}>
        Salvar depósito
      </button>
    </form>
  );
}

function SampleData() {
  const { resetData } = useOperation();
  const { isBusy, submit } = useSubmit();
  const [isConfirming, setIsConfirming] = useState(false);

  return (
    <div className="setting">
      <span>
        <strong>Dados de exemplo</strong>
        <span className="muted block">O que você cadastra fica salvo só neste navegador</span>
      </span>
      <button className="button" onClick={() => setIsConfirming(true)}>
        Restaurar
      </button>
      {isConfirming && (
        <Dialog
          title="Restaurar os dados de exemplo?"
          submitLabel="Apagar e restaurar"
          isSubmitDisabled={isBusy}
          onSubmit={() => submit(resetData, () => setIsConfirming(false))}
          onClose={() => setIsConfirming(false)}
        >
          <p>Produtos, pedidos, veículos e planejamentos que você criou serão apagados. Não dá para desfazer.</p>
        </Dialog>
      )}
    </div>
  );
}

export function SettingsPage() {
  const { catalog, settings, changeSettings } = useOperation();

  return (
    <>
      <PageHeader
        title="Configurações"
        subtitle="Os horários, alertas e trajetos são recalculados ao sair de cada campo"
      />
      <div className="settings">
        {catalog && <DepotForm key={JSON.stringify(catalog.depot)} depot={catalog.depot} />}
        <SettingField label="Horário de saída" hint="Partida de todos os veículos do CD">
          <input
            type="time"
            className="field"
            value={formatTime(settings.departure)}
            onChange={(event) => event.target.value && changeSettings({ departure: parseTime(event.target.value) })}
          />
        </SettingField>
        <SettingField label="Velocidade média (km/h)" hint="Usada para estimar o tempo entre paradas">
          <NumberInput
            min={5}
            max={90}
            value={settings.averageSpeed}
            onChange={(averageSpeed) => changeSettings({ averageSpeed })}
          />
        </SettingField>
        <SettingField label="Tempo por parada (min)" hint="Descarga, conferência e assinatura">
          <NumberInput
            min={1}
            max={120}
            value={settings.minutesPerStop}
            onChange={(minutesPerStop) => changeSettings({ minutesPerStop })}
          />
        </SettingField>
        <SettingField label="Limite de baixa ocupação (%)" hint="Abaixo disso o veículo entra nos alertas">
          <NumberInput
            min={1}
            max={99}
            value={settings.lowOccupancyLimit}
            onChange={(lowOccupancyLimit) => changeSettings({ lowOccupancyLimit })}
          />
        </SettingField>
        <SettingField label="Retorno à base" hint="Inclui a volta ao CD na distância e no tempo">
          <input
            type="checkbox"
            checked={settings.returnsToDepot}
            onChange={(event) => changeSettings({ returnsToDepot: event.target.checked })}
          />
        </SettingField>
        <SampleData />
      </div>
    </>
  );
}
