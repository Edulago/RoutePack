import type { FocusEvent, ReactNode } from 'react';
import { PageHeader } from '../components/ui';
import { formatTime, parseTime } from '../domain/format';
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

export function SettingsPage() {
  const { settings, changeSettings } = useOperation();

  return (
    <>
      <PageHeader title="Configurações" subtitle="Os horários, alertas e trajetos são recalculados ao sair de cada campo" />
      <div className="settings">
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
      </div>
    </>
  );
}
