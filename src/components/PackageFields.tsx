import { formatPackageVolume } from '../domain/format';
import { getVolume } from '../domain/packages';
import type { PackageDraft } from '../services/contracts';
import { FormField } from './form';

export const EMPTY_PACKAGE: PackageDraft = { name: '', weight: NaN, length: NaN, width: NaN, height: NaN };

const MEASURES: { field: Exclude<keyof PackageDraft, 'name'>; label: string }[] = [
  { field: 'weight', label: 'Peso (kg)' },
  { field: 'length', label: 'Comprimento (m)' },
  { field: 'width', label: 'Largura (m)' },
  { field: 'height', label: 'Altura (m)' },
];

type Props = { value: PackageDraft; onChange: (value: PackageDraft) => void };

/** The volume is never typed: it comes from the three dimensions. */
export function PackageFields({ value, onChange }: Props) {
  const volume = getVolume(value);

  return (
    <>
      <div className="form-grid">
        <FormField label="Nome da embalagem" wide>
          <input
            className="field"
            required
            placeholder="Saco 25 kg"
            value={value.name}
            onChange={(event) => onChange({ ...value, name: event.target.value })}
          />
        </FormField>
        {MEASURES.map(({ field, label }) => (
          <FormField key={field} label={label}>
            <input
              type="number"
              className="field"
              required
              min={0.001}
              step="any"
              value={Number.isNaN(value[field]) ? '' : value[field]}
              onChange={(event) => onChange({ ...value, [field]: event.target.valueAsNumber })}
            />
          </FormField>
        ))}
      </div>
      <p className="muted">Volume calculado: {Number.isNaN(volume) ? '–' : formatPackageVolume(volume)}</p>
    </>
  );
}
